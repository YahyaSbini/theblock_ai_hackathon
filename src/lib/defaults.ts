import type { Edge, Node } from "@xyflow/react";
import type { GridItem, Sprite } from "./types";

export const DEFAULT_NODES: Node[] = [
  {
    id: "goal-1",
    type: "goalNode",
    position: { x: 40, y: 20 },
    data: {
      agentName: "Bloop",
      avatar: "🤖",
      persona: "A curious, cheerful explorer who thinks out loud.",
      primaryGoal: "Find the key, then reach the door.",
    },
  },
  {
    id: "tool-car",
    type: "canvasToolNode",
    position: { x: -260, y: 460 },
    data: { tool: "use_car" },
  },
  {
    id: "tool-look",
    type: "canvasToolNode",
    position: { x: 30, y: 460 },
    data: { tool: "inspect_surroundings" },
  },
  {
    id: "tool-say",
    type: "canvasToolNode",
    position: { x: 320, y: 460 },
    data: { tool: "speak_loud" },
  },
  {
    id: "tool-home",
    type: "canvasToolNode",
    position: { x: 610, y: 460 },
    data: { tool: "go_home" },
  },
  {
    id: "web-phone",
    type: "webToolNode",
    position: { x: 900, y: 460 },
    data: { tool: "call_web_friend" },
  },
];

export const DEFAULT_EDGES: Edge[] = [
  "tool-car",
  "tool-look",
  "tool-say",
  "tool-home",
  "web-phone",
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
  { id: "house-1", type: "house", x: 0, y: 7 },
  { id: "key-1", type: "key", x: 6, y: 1 },
  { id: "door-1", type: "door", x: 7, y: 7 },
  { id: "gem-1", type: "gem", x: 2, y: 5 },
  { id: "pizza-1", type: "pizza", x: 1, y: 2 },
  { id: "car-1", type: "car", x: 3, y: 6 },
  { id: "cone-1", type: "pipe", x: 3, y: 3 },
  { id: "cone-2", type: "pipe", x: 4, y: 3 },
  { id: "cone-3", type: "pipe", x: 5, y: 3 },
  { id: "cone-4", type: "pipe", x: 5, y: 4 },
];
