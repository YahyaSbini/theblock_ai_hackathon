export type Facing = "up" | "down" | "left" | "right";

export type GridItemType = "key" | "door" | "gem" | "obstacle";

export interface GridItem {
  id: string;
  type: GridItemType;
  x: number;
  y: number;
}

export interface Sprite {
  x: number;
  y: number;
  facing: Facing;
  speechText?: string;
}

export type CanvasToolKind = "move_sprite" | "speak" | "check_surroundings";
export type WebToolKind = "search_web" | "read_webpage";

export interface GoalNodeData extends Record<string, unknown> {
  agentName: string;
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
export const MAX_AGENT_STEPS = 8;
export const AGENT_TIMEOUT_MS = 30_000;
export const MAX_SCRAPE_CHARS = 6000; // ~1500 tokens
