export type Facing = "up" | "down" | "left" | "right";

/** `obstacle` only appears in boards saved before the toy drawer shipped. */
export type GridItemType =
  | "house"
  | "car"
  | "pizza"
  | "key"
  | "pipe"
  | "gem"
  | "door"
  | "obstacle";

export interface GridItem {
  id: string;
  type: GridItemType;
  x: number;
  y: number;
}

export type AgentAvatar = "🤖" | "🐱" | "🐶" | "🚀";

export interface Sprite {
  x: number;
  y: number;
  facing: Facing;
  speechText?: string;
}

export type CanvasToolKind =
  | "use_car"
  | "go_home"
  | "inspect_surroundings"
  | "speak_loud";
export type WebToolKind = "call_web_friend";
export type ToolKind = CanvasToolKind | WebToolKind;

export interface GoalNodeData extends Record<string, unknown> {
  agentName: string;
  avatar: AgentAvatar;
  persona: string;
  primaryGoal: string;
}

export interface CanvasToolNodeData extends Record<string, unknown> {
  tool: CanvasToolKind;
}

export interface WebToolNodeData extends Record<string, unknown> {
  tool: WebToolKind;
}

export type LoopiNodeType = "goalNode" | "canvasToolNode" | "webToolNode";

export const GRID_SIZE = 8;
export const MAX_AGENT_STEPS = 20;
export const AGENT_TIMEOUT_MS = 120_000;
export const MAX_SCRAPE_CHARS = 6000; // ~1500 tokens
