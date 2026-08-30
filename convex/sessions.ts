import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { facingValidator, gridItemValidator } from "./schema";
import type { Doc } from "./_generated/dataModel";

export const GRID_SIZE = 8;

const DEFAULT_SPRITE = { x: 0, y: 0, facing: "right" as const };

const DEFAULT_GRID_ITEMS = [
  { id: "key-1", type: "key" as const, x: 6, y: 1 },
  { id: "door-1", type: "door" as const, x: 7, y: 7 },
  { id: "gem-1", type: "gem" as const, x: 2, y: 5 },
  { id: "wall-1", type: "obstacle" as const, x: 3, y: 3 },
  { id: "wall-2", type: "obstacle" as const, x: 4, y: 3 },
  { id: "wall-3", type: "obstacle" as const, x: 5, y: 3 },
  { id: "wall-4", type: "obstacle" as const, x: 5, y: 4 },
];

/** Creates the demo project + sandbox on first load, then returns the project. */
export const ensureProject = mutation({
  args: { title: v.optional(v.string()) },
  returns: v.id("projects"),
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("projects").first();
    if (existing) return existing._id;

    const projectId = await ctx.db.insert("projects", {
      title: args.title ?? "My First Agent",
      nodes: [],
      edges: [],
    });
    await ctx.db.insert("sandboxState", {
      projectId,
      isRunning: false,
      sprite: DEFAULT_SPRITE,
      gridItems: DEFAULT_GRID_ITEMS,
      inventory: [],
    });
    return projectId;
  },
});

export const getProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => ctx.db.get(args.projectId),
});

export const saveGraph = mutation({
  args: {
    projectId: v.id("projects"),
    nodes: v.any(),
    edges: v.any(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.projectId, {
      nodes: args.nodes,
      edges: args.edges,
      graphInitialized: true,
    });
    return null;
  },
});

export const getSandboxState = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) =>
    ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique(),
});

export const getExecutionLogs = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) =>
    ctx.db
      .query("executionLogs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("desc")
      .take(30),
});

export const readSandbox = internalQuery({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) =>
    ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique(),
});

export const readProject = internalQuery({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => ctx.db.get(args.projectId),
});

export const setRunning = mutation({
  args: { projectId: v.id("projects"), isRunning: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (!sandbox) return null;
    await ctx.db.patch(sandbox._id, {
      isRunning: args.isRunning,
      activeNodeId: args.isRunning ? sandbox.activeNodeId : undefined,
    });
    return null;
  },
});

export const setRunningInternal = internalMutation({
  args: { projectId: v.id("projects"), isRunning: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (!sandbox) return null;
    await ctx.db.patch(sandbox._id, {
      isRunning: args.isRunning,
      activeNodeId: args.isRunning ? sandbox.activeNodeId : undefined,
    });
    return null;
  },
});

export const setActiveNode = internalMutation({
  args: { projectId: v.id("projects"), nodeId: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (!sandbox) return null;
    await ctx.db.patch(sandbox._id, { activeNodeId: args.nodeId });
    return null;
  },
});

export const setSpeech = internalMutation({
  args: { projectId: v.id("projects"), text: v.optional(v.string()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (!sandbox) return null;
    await ctx.db.patch(sandbox._id, {
      sprite: { ...sandbox.sprite, speechText: args.text },
    });
    return null;
  },
});

export const updateSpritePos = internalMutation({
  args: {
    projectId: v.id("projects"),
    x: v.number(),
    y: v.number(),
    facing: facingValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (!sandbox) return null;
    await ctx.db.patch(sandbox._id, {
      sprite: {
        ...sandbox.sprite,
        x: args.x,
        y: args.y,
        facing: args.facing,
      },
    });
    return null;
  },
});

/** Moves a board item into the backpack so it stops rendering on the grid. */
export const collectItem = internalMutation({
  args: { projectId: v.id("projects"), itemId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (!sandbox) return null;
    const item = sandbox.gridItems.find((g) => g.id === args.itemId);
    if (!item) return null;
    const inventory = sandbox.inventory ?? [];
    await ctx.db.patch(sandbox._id, {
      gridItems: sandbox.gridItems.filter((g) => g.id !== args.itemId),
      inventory: inventory.includes(item.type)
        ? inventory
        : [...inventory, item.type],
    });
    return null;
  },
});

export const setGridItems = mutation({
  args: {
    projectId: v.id("projects"),
    gridItems: v.array(gridItemValidator),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (!sandbox) return null;
    await ctx.db.patch(sandbox._id, { gridItems: args.gridItems });
    return null;
  },
});

export const resetGrid = mutation({
  args: { projectId: v.id("projects") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const sandbox = await ctx.db
      .query("sandboxState")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .unique();
    if (sandbox) {
      await ctx.db.patch(sandbox._id, {
        isRunning: false,
        activeNodeId: undefined,
        sprite: DEFAULT_SPRITE,
        gridItems: DEFAULT_GRID_ITEMS,
        inventory: [],
      });
    }
    const logs = await ctx.db
      .query("executionLogs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    await Promise.all(logs.map((log: Doc<"executionLogs">) => ctx.db.delete(log._id)));
    return null;
  },
});

export const appendLog = internalMutation({
  args: {
    projectId: v.id("projects"),
    stepIndex: v.number(),
    nodeId: v.string(),
    toolName: v.string(),
    inputArgs: v.string(),
    resultSummary: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("executionLogs", { ...args, createdAt: Date.now() });
    return null;
  },
});
