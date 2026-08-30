import type { CanvasToolKind, ToolKind, WebToolKind } from "./types";

export interface BlockStyle {
  emoji: string;
  label: string;
  hint: string;
  bg: string;
  border: string;
  text: string;
}

export const BRAIN_STYLE: BlockStyle = {
  emoji: "🧠",
  label: "Agent Brain",
  hint: "Who am I and what is my mission?",
  bg: "#FEF3C7",
  border: "#F59E0B",
  text: "#78350F",
};

export const BLOCKS: Record<ToolKind, BlockStyle> = {
  use_car: {
    emoji: "🚗",
    label: "Turbo Car",
    hint: "Vroom! Zip across tiles in one jump.",
    bg: "#FFE4E6",
    border: "#FB7185",
    text: "#881337",
  },
  go_home: {
    emoji: "🏠",
    label: "Home Base",
    hint: "Safely return home with your treasures.",
    bg: "#F3E8FF",
    border: "#C084FC",
    text: "#581C87",
  },
  inspect_surroundings: {
    emoji: "🔍",
    label: "Inspector",
    hint: "Peek at the tiles right next to you.",
    bg: "#DCFCE7",
    border: "#4ADE80",
    text: "#14532D",
  },
  speak_loud: {
    emoji: "📢",
    label: "Megaphone",
    hint: "Pop a comic speech bubble on the playground.",
    bg: "#FEF9C3",
    border: "#FACC15",
    text: "#713F12",
  },
  call_web_friend: {
    emoji: "📱",
    label: "Smart Phone",
    hint: "Ask the internet for clues using Context.dev!",
    bg: "#E0F2FE",
    border: "#38BDF8",
    text: "#0369A1",
  },
};

export const CANVAS_TOOL_OPTIONS: readonly CanvasToolKind[] = [
  "use_car",
  "inspect_surroundings",
  "speak_loud",
  "go_home",
];

export const WEB_TOOL_OPTIONS: readonly WebToolKind[] = ["call_web_friend"];

/** Graphs saved before the toybox rename still carry the old tool ids. */
const LEGACY_TOOLS: Record<string, ToolKind> = {
  move_sprite: "use_car",
  speak: "speak_loud",
  check_surroundings: "inspect_surroundings",
  search_web: "call_web_friend",
  read_webpage: "call_web_friend",
};

export function normalizeTool<T extends ToolKind>(
  tool: unknown,
  allowed: readonly T[],
): T {
  const fallback = allowed[0];
  if (typeof tool !== "string") return fallback;
  const resolved = (tool in BLOCKS ? (tool as ToolKind) : LEGACY_TOOLS[tool]) as
    | T
    | undefined;
  return resolved && allowed.includes(resolved) ? resolved : fallback;
}
