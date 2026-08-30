"use node";

import OpenAI from "openai";
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/chat/completions";
import { v } from "convex/values";
import { action, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { readWebpage, searchWeb } from "./tools/contextDev";
import {
  describeSurroundings,
  homeTile,
  isBlocking,
  isCollectible,
  itemAt,
  routeTo,
  walk,
  type Facing,
  type GridItem,
} from "./tools/canvasOps";

const MAX_STEPS = 20;
const STOPPED_MESSAGE = "Okay, I stopped!";
const TIMEOUT_MS = 120_000;
const MODEL = process.env.LOOPI_MODEL ?? "mistral-small-latest";
const BASE_URL = "https://api.mistral.ai/v1";

/** "answered" is spoken by the sprite; every other outcome needs a UI notice. */
const runStatusValidator = v.union(
  v.literal("answered"),
  v.literal("blocked"),
  v.literal("stopped"),
  v.literal("timeout"),
  v.literal("exhausted"),
);

type RunStatus = "answered" | "blocked" | "stopped" | "timeout" | "exhausted";

interface RunResult {
  finalMessage: string;
  steps: number;
  status: RunStatus;
}

type ToolKind =
  | "use_car"
  | "speak_loud"
  | "inspect_surroundings"
  | "go_home"
  | "deposit_backpack"
  | "call_web_friend";

/** Home Base exposes two calls, so one node can back several tools. */
const NODE_TOOLS: Record<string, ToolKind[]> = {
  use_car: ["use_car"],
  speak_loud: ["speak_loud"],
  inspect_surroundings: ["inspect_surroundings"],
  go_home: ["go_home", "deposit_backpack"],
  call_web_friend: ["call_web_friend"],
};

/** Graphs saved before the toybox rename still carry the old tool ids. */
const LEGACY_TOOL_IDS: Record<string, string> = {
  move_sprite: "use_car",
  speak: "speak_loud",
  check_surroundings: "inspect_surroundings",
  search_web: "call_web_friend",
  read_webpage: "call_web_friend",
};

const TOOL_DEFS: Record<ToolKind, ChatCompletionTool> = {
  use_car: {
    type: "function",
    function: {
      name: "use_car",
      description:
        "Drive across the board in one direction, up to 3 tiles in a single jump.",
      parameters: {
        type: "object",
        properties: {
          direction: { type: "string", enum: ["up", "down", "left", "right"] },
          speed: { type: "integer", minimum: 1, maximum: 3 },
        },
        required: ["direction", "speed"],
      },
    },
  },
  speak_loud: {
    type: "function",
    function: {
      name: "speak_loud",
      description: "Say something out loud in a speech bubble above the agent.",
      parameters: {
        type: "object",
        properties: { message: { type: "string" } },
        required: ["message"],
      },
    },
  },
  inspect_surroundings: {
    type: "function",
    function: {
      name: "inspect_surroundings",
      description: "Look around and describe the nearby tiles and toys.",
      parameters: { type: "object", properties: {} },
    },
  },
  go_home: {
    type: "function",
    function: {
      name: "go_home",
      description: "Travel back to the house tile on the board.",
      parameters: { type: "object", properties: {} },
    },
  },
  deposit_backpack: {
    type: "function",
    function: {
      name: "deposit_backpack",
      description:
        "Drop everything in the backpack at home. Only works while standing on the house.",
      parameters: { type: "object", properties: {} },
    },
  },
  call_web_friend: {
    type: "function",
    function: {
      name: "call_web_friend",
      description:
        "Phone a web friend for a clue. Pass a search question or a full URL to read.",
      parameters: {
        type: "object",
        properties: { query_or_url: { type: "string" } },
        required: ["query_or_url"],
      },
    },
  },
};

interface GraphNode {
  id: string;
  type?: string;
  data?: Record<string, unknown>;
}

interface GraphEdge {
  source: string;
  target: string;
}

/** Tool nodes reachable from the goal node, keyed by tool name. */
function collectTools(nodes: GraphNode[], edges: GraphEdge[]) {
  const goal = nodes.find((n) => n.type === "goalNode");
  if (!goal) return { goal: undefined, toolNodes: new Map<ToolKind, string>() };

  const reachable = new Set<string>();
  const queue = [goal.id];
  while (queue.length) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (edge.source === current && !reachable.has(edge.target)) {
        reachable.add(edge.target);
        queue.push(edge.target);
      }
    }
  }

  const toolNodes = new Map<ToolKind, string>();
  for (const node of nodes) {
    if (!reachable.has(node.id)) continue;
    if (node.type === "webToolNode") {
      if (!toolNodes.has("call_web_friend")) {
        toolNodes.set("call_web_friend", node.id);
      }
      continue;
    }
    if (node.type !== "canvasToolNode") continue;
    const raw = node.data?.tool;
    if (typeof raw !== "string") continue;
    const resolved = LEGACY_TOOL_IDS[raw] ?? raw;
    for (const tool of NODE_TOOLS[resolved] ?? []) {
      if (!toolNodes.has(tool)) toolNodes.set(tool, node.id);
    }
  }
  return { goal, toolNodes };
}

export const runAgent = action({
  args: { projectId: v.id("projects") },
  returns: v.object({
    finalMessage: v.string(),
    steps: v.number(),
    status: runStatusValidator,
  }),
  handler: async (ctx, args): Promise<RunResult> => {
    const projectId = args.projectId as Id<"projects">;
    const deadline = Date.now() + TIMEOUT_MS;

    const project = await ctx.runQuery(internal.sessions.readProject, {
      projectId,
    });
    let sandbox = await ctx.runQuery(internal.sessions.readSandbox, {
      projectId,
    });
    if (!project || !sandbox) throw new Error("Project not found");

    const nodes = (project.nodes ?? []) as GraphNode[];
    const edges = (project.edges ?? []) as GraphEdge[];
    const { goal, toolNodes } = collectTools(nodes, edges);

    if (!goal) {
      return {
        finalMessage: "Add an Agent Brain block first!",
        steps: 0,
        status: "blocked",
      };
    }
    if (toolNodes.size === 0) {
      return {
        finalMessage: "Connect at least one action block to the brain!",
        steps: 0,
        status: "blocked",
      };
    }

    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) throw new Error("MISTRAL_API_KEY is not set");
    const llm = new OpenAI({ apiKey, baseURL: BASE_URL });

    const agentName = (goal.data?.agentName as string) || "Loopi";
    const persona =
      (goal.data?.persona as string) || "a cheerful, curious helper";
    const primaryGoal =
      (goal.data?.primaryGoal as string) || "explore the board";

    const messages: ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: [
          `You are ${agentName}, ${persona}. You are playing on an 8x8 grid board, talking to children aged 7-12.`,
          `Your mission: ${primaryGoal}`,
          "Use the tools you have to act. Keep every spoken message short, kind, and simple.",
          "Never describe an action in words instead of calling its tool. If the mission mentions going home or unpacking, call go_home and then deposit_backpack, and never say you are home or unpacked until those tools have run.",
          "Every move reports where you are and what is around you. If a direction is blocked, never repeat that same move — go around the road cones by driving on another axis first.",
          `You have at most ${MAX_STEPS} tool calls. When the mission is done, reply with a short sentence instead of calling a tool.`,
          describeSurroundings(
            sandbox.sprite,
            sandbox.gridItems as GridItem[],
            sandbox.backpack ?? sandbox.inventory ?? [],
          ),
        ].join("\n\n"),
      },
      { role: "user", content: `Start your mission: ${primaryGoal}` },
    ];

    const tools = [...toolNodes.keys()].map((kind) => TOOL_DEFS[kind]);

    await ctx.runMutation(internal.sessions.setRunningInternal, {
      projectId,
      isRunning: true,
    });

    let steps = 0;
    let toolCalls = 0;
    let finalMessage = "I ran out of steps for now!";
    let status: RunStatus = "exhausted";

    try {
      for (steps = 0; steps < MAX_STEPS && toolCalls < MAX_STEPS; steps++) {
        if (Date.now() > deadline) {
          finalMessage = "That took too long — let's try again!";
          status = "timeout";
          break;
        }
        if (await isStopped(ctx, projectId)) {
          finalMessage = STOPPED_MESSAGE;
          status = "stopped";
          break;
        }

        let completion;
        try {
          completion = await llm.chat.completions.create(
            { model: MODEL, messages, tools, tool_choice: "auto" },
            { signal: AbortSignal.timeout(deadline - Date.now()) },
          );
        } catch (e) {
          if (Date.now() >= deadline) {
            finalMessage = "That took too long — let's try again!";
            status = "timeout";
            break;
          }
          throw e;
        }

        const choice = completion.choices[0].message;
        messages.push(choice);

        const calls = choice.tool_calls ?? [];
        if (calls.length === 0) {
          finalMessage = choice.content ?? "All done!";
          status = "answered";
          await ctx.runMutation(internal.sessions.setSpeech, {
            projectId,
            text: finalMessage,
          });
          break;
        }

        let stopped = false;
        let timedOut = false;
        for (const call of calls) {
          if (call.type !== "function") continue;
          if (Date.now() >= deadline) {
            timedOut = true;
            break;
          }
          if (await isStopped(ctx, projectId)) {
            stopped = true;
            break;
          }
          // A completion can return several calls at once; each one spends a step.
          if (toolCalls >= MAX_STEPS) break;
          toolCalls++;
          const toolName = call.function.name as ToolKind;
          const nodeId = toolNodes.get(toolName);
          const rawArgs = call.function.arguments || "{}";

          await ctx.runMutation(internal.sessions.setActiveNode, {
            projectId,
            nodeId,
          });

          const result = await executeTool(
            ctx,
            projectId,
            toolName,
            rawArgs,
            sandbox,
            deadline,
          );

          const refreshed = await ctx.runQuery(internal.sessions.readSandbox, {
            projectId,
          });
          if (refreshed) sandbox = refreshed;

          await ctx.runMutation(internal.sessions.appendLog, {
            projectId,
            stepIndex: steps,
            nodeId: nodeId ?? "",
            toolName,
            inputArgs: rawArgs,
            resultSummary: result.slice(0, 400),
          });

          messages.push({
            role: "tool",
            tool_call_id: call.id,
            content: result,
          });
        }

        await ctx.runMutation(internal.sessions.setActiveNode, {
          projectId,
          nodeId: undefined,
        });

        if (stopped) {
          finalMessage = STOPPED_MESSAGE;
          status = "stopped";
          break;
        }
        if (timedOut) {
          finalMessage = "That took too long — let's try again!";
          status = "timeout";
          break;
        }
      }
    } finally {
      await ctx.runMutation(internal.sessions.setActiveNode, {
        projectId,
        nodeId: undefined,
      });
      await ctx.runMutation(internal.sessions.setRunningInternal, {
        projectId,
        isRunning: false,
      });
    }

    return { finalMessage, steps, status };
  },
});

/** The Stop button flips `isRunning` off; the loop polls it between tool calls. */
async function isStopped(ctx: ActionCtx, projectId: Id<"projects">) {
  const sandbox = await ctx.runQuery(internal.sessions.readSandbox, {
    projectId,
  });
  return sandbox ? !sandbox.isRunning : true;
}

/** Keeps web lookups inside the run's 30s budget instead of hanging on a stalled provider. */
async function withDeadline(
  deadline: number,
  call: (signal: AbortSignal) => Promise<string>,
): Promise<string> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) return "That lookup ran out of time.";
  try {
    return await call(AbortSignal.timeout(remaining));
  } catch (e) {
    if ((e as Error).name === "TimeoutError" || Date.now() >= deadline) {
      return "That lookup ran out of time.";
    }
    throw e;
  }
}

async function executeTool(
  ctx: ActionCtx,
  projectId: Id<"projects">,
  toolName: ToolKind,
  rawArgs: string,
  sandbox: {
    sprite: { x: number; y: number; facing: Facing; speechText?: string };
    gridItems: GridItem[];
    backpack?: string[];
    inventory?: string[];
  },
  deadline: number,
): Promise<string> {
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(rawArgs) as Record<string, unknown>;
  } catch {
    return "Those tool inputs were not valid JSON.";
  }

  const backpack = sandbox.backpack ?? sandbox.inventory ?? [];

  switch (toolName) {
    case "use_car": {
      const direction = (parsed.direction as Facing) ?? "right";
      const speed = Math.max(1, Math.min(3, Number(parsed.speed ?? 1)));
      const next = walk(sandbox.sprite, direction, speed, sandbox.gridItems);
      await ctx.runMutation(internal.sessions.updateSpritePos, {
        projectId,
        x: next.x,
        y: next.y,
        facing: direction,
      });

      const board = {
        gridItems: [...sandbox.gridItems],
        backpack: [...backpack],
      };
      const picked = await collectAt(ctx, projectId, next, board);
      const move =
        next.travelled === 0
          ? `You could not drive ${direction} — ${next.blocked ? "a road cone or the board edge is right there" : "nothing moved"}. Pick another direction.`
          : `Vroom! Drove ${next.travelled} tile(s) ${direction} to (${next.x}, ${next.y}).${
              next.blocked ? " Then a road cone stopped you." : ""
            }`;

      return `${move}${picked}\n\n${describeSurroundings(
        { ...next, facing: direction },
        board.gridItems,
        board.backpack,
      )}`;
    }

    case "go_home": {
      const home = homeTile(sandbox.gridItems);
      if (!home) return "There is no house on the board yet.";
      const route = routeTo(sandbox.sprite, home, sandbox.gridItems);
      await ctx.runMutation(internal.sessions.updateSpritePos, {
        projectId,
        x: route.x,
        y: route.y,
        facing: route.facing,
      });

      const board = {
        gridItems: [...sandbox.gridItems],
        backpack: [...backpack],
      };
      let picked = "";
      for (const tile of route.path) {
        picked += await collectAt(ctx, projectId, tile, board);
      }

      return route.arrived
        ? `You drove home to (${route.x}, ${route.y}).${picked}`
        : `You got as far as (${route.x}, ${route.y}) — the house is walled in by road cones.${picked}`;
    }

    case "deposit_backpack": {
      const home = homeTile(sandbox.gridItems);
      if (!home) return "There is no house on the board yet.";
      if (sandbox.sprite.x !== home.x || sandbox.sprite.y !== home.y) {
        return "You have to be standing on the house to unpack.";
      }
      if (backpack.length === 0) return "Your backpack is already empty.";
      const dropped = await ctx.runMutation(internal.sessions.emptyBackpack, {
        projectId,
      });
      return `You unpacked ${dropped.join(", ")} at home!`;
    }

    case "speak_loud": {
      const message = String(parsed.message ?? "");
      await ctx.runMutation(internal.sessions.setSpeech, {
        projectId,
        text: message,
      });
      return `You said: "${message}"`;
    }

    case "inspect_surroundings":
      return describeSurroundings(sandbox.sprite, sandbox.gridItems, backpack);

    case "call_web_friend": {
      const input = String(parsed.query_or_url ?? "").trim();
      if (!input) return "Tell your web friend what to look for.";
      return /^https?:\/\//i.test(input)
        ? withDeadline(deadline, (signal) => readWebpage(input, signal))
        : withDeadline(deadline, (signal) => searchWeb(input, signal));
    }

    default:
      return "That tool is not available.";
  }
}

/**
 * Picks up whatever the agent just drove onto, or reports the door state.
 * `board` is mutated so later tiles and the tool's reply see the pickup.
 */
async function collectAt(
  ctx: ActionCtx,
  projectId: Id<"projects">,
  position: { x: number; y: number },
  board: { gridItems: GridItem[]; backpack: string[] },
): Promise<string> {
  const landedOn = itemAt(position, board.gridItems);
  if (!landedOn || isBlocking(landedOn.type)) return "";

  if (isCollectible(landedOn.type)) {
    await ctx.runMutation(internal.sessions.collectItem, {
      projectId,
      itemId: landedOn.id,
    });
    board.gridItems = board.gridItems.filter((i) => i.id !== landedOn.id);
    board.backpack.push(landedOn.type);
    return ` You popped the ${landedOn.type} into your backpack!`;
  }
  if (landedOn.type === "door") {
    return board.backpack.includes("key")
      ? " You reached the door and your key opens it!"
      : " You reached the door, but it is locked. You need the key.";
  }
  if (landedOn.type === "house") return " You are standing on your house.";
  return "";
}
