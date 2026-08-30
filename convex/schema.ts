import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const facingValidator = v.union(
  v.literal("up"),
  v.literal("down"),
  v.literal("left"),
  v.literal("right"),
);

export const gridItemValidator = v.object({
  id: v.string(),
  type: v.union(
    v.literal("key"),
    v.literal("door"),
    v.literal("gem"),
    v.literal("obstacle"),
  ),
  x: v.number(),
  y: v.number(),
});

export const spriteValidator = v.object({
  x: v.number(),
  y: v.number(),
  facing: facingValidator,
  speechText: v.optional(v.string()),
});

export default defineSchema({
  projects: defineTable({
    title: v.string(),
    nodes: v.any(),
    edges: v.any(),
    /** False until the studio seeds the starter graph, so an emptied board stays empty. */
    graphInitialized: v.optional(v.boolean()),
  }),

  sandboxState: defineTable({
    projectId: v.id("projects"),
    isRunning: v.boolean(),
    activeNodeId: v.optional(v.string()),
    sprite: spriteValidator,
    gridItems: v.array(gridItemValidator),
    inventory: v.optional(v.array(v.string())),
  }).index("by_project", ["projectId"]),

  executionLogs: defineTable({
    projectId: v.id("projects"),
    stepIndex: v.number(),
    nodeId: v.string(),
    toolName: v.string(),
    inputArgs: v.string(),
    resultSummary: v.string(),
    createdAt: v.number(),
  }).index("by_project", ["projectId"]),
});
