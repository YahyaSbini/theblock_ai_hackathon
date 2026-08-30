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
  itemAt,
  walk,
  type Facing,
  type GridItem,
} from "./tools/canvasOps";

const MAX_STEPS = 8;
const STOPPED_MESSAGE = "Okay, I stopped!";
const TIMEOUT_MS = 30_000;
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
  | "move_sprite"
  | "speak"
  | "check_surroundings"
  | "search_web"
  | "read_webpage";

const TOOL_DEFS: Record<ToolKind, ChatCompletionTool> = {
  move_sprite: {
    type: "function",
    function: {
      name: "move_sprite",
      description: "Walk the sprite across the board in one direction.",
      parameters: {
        type: "object",
        properties: {
          direction: { type: "string", enum: ["up", "down", "left", "right"] },
          steps: { type: "integer", minimum: 1, maximum: 8 },
        },
        required: ["direction", "steps"],
      },
    },
  },
  speak: {
    type: "function",
    function: {
      name: "speak",
      description: "Say something out loud in a speech bubble above the sprite.",
      parameters: {
        type: "object",
        properties: { message: { type: "string" } },
        required: ["message"],
      },
    },
  },
  check_surroundings: {
    type: "function",
    function: {
      name: "check_surroundings",
      description: "Look around and describe the nearby tiles and items.",
      parameters: { type: "object", properties: {} },
    },
  },
  search_web: {
    type: "function",
    function: {
      name: "search_web",
      description: "Search the web for a clue or fact.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
    },
  },
  read_webpage: {
    type: "function",
    function: {
      name: "read_webpage",
      description: "Read a web page and return its text.",
      parameters: {
        type: "object",
        properties: { url: { type: "string" } },
        required: ["url"],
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
    if (node.type !== "canvasToolNode" && node.type !== "webToolNode") continue;
    const tool = node.data?.tool as ToolKind | undefined;
    if (tool && TOOL_DEFS[tool] && !toolNodes.has(tool)) {
      toolNodes.set(tool, node.id);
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
          `You have at most ${MAX_STEPS} tool calls. When the mission is done, reply with a short sentence instead of calling a tool.`,
          describeSurroundings(
            sandbox.sprite,
            sandbox.gridItems as GridItem[],
            sandbox.inventory ?? [],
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

  switch (toolName) {
    case "move_sprite": {
      const direction = (parsed.direction as Facing) ?? "right";
      const steps = Number(parsed.steps ?? 1);
      const next = walk(sandbox.sprite, direction, steps, sandbox.gridItems);
      await ctx.runMutation(internal.sessions.updateSpritePos, {
        projectId,
        x: next.x,
        y: next.y,
        facing: direction,
      });

      const landedOn = itemAt(next, sandbox.gridItems);
      let extra = "";
      if (landedOn && landedOn.type !== "obstacle") {
        if (landedOn.type === "key" || landedOn.type === "gem") {
          await ctx.runMutation(internal.sessions.collectItem, {
            projectId,
            itemId: landedOn.id,
          });
          extra = ` You picked up the ${landedOn.type}!`;
        } else if (landedOn.type === "door") {
          const hasKey = (sandbox.inventory ?? []).includes("key");
          extra = hasKey
            ? " You reached the door and your key opens it!"
            : " You reached the door, but it is locked. You need the key.";
        }
      }

      return `Moved ${next.travelled} step(s) ${direction} to (${next.x}, ${next.y}).${
        next.blocked ? " Something blocked the way." : ""
      }${extra}`;
    }

    case "speak": {
      const message = String(parsed.message ?? "");
      await ctx.runMutation(internal.sessions.setSpeech, {
        projectId,
        text: message,
      });
      return `You said: "${message}"`;
    }

    case "check_surroundings":
      return describeSurroundings(
        sandbox.sprite,
        sandbox.gridItems,
        sandbox.inventory ?? [],
      );

    case "search_web":
      return withDeadline(deadline, (signal) =>
        searchWeb(String(parsed.query ?? ""), signal),
      );

    case "read_webpage":
      return withDeadline(deadline, (signal) =>
        readWebpage(String(parsed.url ?? ""), signal),
      );

    default:
      return "That tool is not available.";
  }
}
