import type { Edge, Node } from "@xyflow/react";
import type { GridItem, Sprite } from "./types";

export const DEFAULT_NODES: Node[] = [
  {
    id: "goal-1",
    type: "goalNode",
    position: { x: 40, y: 20 },
    data: {
      agentName: "Bloop",
      persona: "A curious, cheerful explorer who thinks out loud.",
      primaryGoal: "Find the key, then reach the door.",
    },
  },
  {
    id: "tool-move",
    type: "canvasToolNode",
    position: { x: -160, y: 300 },
    data: { tool: "move_sprite" },
  },
  {
    id: "tool-look",
    type: "canvasToolNode",
    position: { x: 110, y: 300 },
    data: { tool: "check_surroundings" },
  },
  {
    id: "tool-say",
    type: "canvasToolNode",
    position: { x: 380, y: 300 },
    data: { tool: "speak" },
  },
  {
    id: "web-search",
    type: "webToolNode",
    position: { x: 650, y: 300 },
    data: { tool: "search_web" },
  },
];

export const DEFAULT_EDGES: Edge[] = [
  "tool-move",
  "tool-look",
  "tool-say",
  "web-search",
].map((target) => ({
  id: `goal-1-${target}`,
  source: "goal-1",
  target,
  type: "deletable",
  animated: true,
  style: { stroke: "#CBD5E1" },
}));

export const DEFAULT_SPRITE: Sprite = { x: 0, y: 0, facing: "right" };

export const DEFAULT_GRID_ITEMS: GridItem[] = [
  { id: "key-1", type: "key", x: 6, y: 1 },
  { id: "door-1", type: "door", x: 7, y: 7 },
  { id: "gem-1", type: "gem", x: 2, y: 5 },
  { id: "wall-1", type: "obstacle", x: 3, y: 3 },
  { id: "wall-2", type: "obstacle", x: 4, y: 3 },
  { id: "wall-3", type: "obstacle", x: 5, y: 3 },
  { id: "wall-4", type: "obstacle", x: 5, y: 4 },
];
