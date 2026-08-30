"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Edge, Node } from "@xyflow/react";
import { useAction, useConvex, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  DEFAULT_EDGES,
  DEFAULT_GRID_ITEMS,
  DEFAULT_NODES,
  DEFAULT_SPRITE,
} from "@/lib/defaults";
import type { AgentAvatar, GridItem, GridItemType, Sprite } from "@/lib/types";

const SAVE_DEBOUNCE_MS = 400;

/**
 * Owns the Convex-backed project: loads the graph once, debounces writes back,
 * and exposes live sandbox state for the board.
 */
export function useLoopiProject() {
  const convex = useConvex();
  const [projectId, setProjectId] = useState<Id<"projects"> | null>(null);
  const [nodes, setNodes] = useState<Node[]>(DEFAULT_NODES);
  const [edges, setEdges] = useState<Edge[]>(DEFAULT_EDGES);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const loadedRef = useRef(false);
  const runningRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<(() => void) | null>(null);

  const ensureProject = useMutation(api.sessions.ensureProject);
  const saveGraph = useMutation(api.sessions.saveGraph);
  const resetGrid = useMutation(api.sessions.resetGrid);
  const setRunning = useMutation(api.sessions.setRunning);
  const placeGridItem = useMutation(api.sessions.placeGridItem);
  const removeGridItem = useMutation(api.sessions.removeGridItem);
  const runAgentAction = useAction(api.agent.runAgent);

  useEffect(() => {
    if (!convex) return;
    let cancelled = false;
    ensureProject({})
      .then(async (id) => {
        if (cancelled) return;
        setProjectId(id);
        const project = await convex.query(api.sessions.getProject, {
          projectId: id,
        });
        const savedNodes = (project?.nodes ?? []) as Node[];
        // Projects predating `graphInitialized` still own a real graph.
        if (project?.graphInitialized || savedNodes.length > 0) {
          setNodes(savedNodes);
          setEdges((project?.edges ?? []) as Edge[]);
        } else {
          await saveGraph({
            projectId: id,
            nodes: DEFAULT_NODES,
            edges: DEFAULT_EDGES,
          });
        }
        loadedRef.current = true;
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [convex, ensureProject, saveGraph]);

  const sandbox = useQuery(
    api.sessions.getSandboxState,
    projectId ? { projectId } : "skip",
  );
  const logs = useQuery(
    api.sessions.getExecutionLogs,
    projectId ? { projectId } : "skip",
  );

  const onGraphChange = useCallback(
    (nextNodes: Node[], nextEdges: Edge[]) => {
      setNodes(nextNodes);
      setEdges(nextEdges);
      if (!projectId || !loadedRef.current) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const flush = () => {
        pendingSave.current = null;
        void saveGraph({
          projectId,
          nodes: nextNodes,
          edges: nextEdges,
        });
      };
      pendingSave.current = flush;
      saveTimer.current = setTimeout(flush, SAVE_DEBOUNCE_MS);
    },
    [projectId, saveGraph],
  );

  // A debounced edit must still reach Convex if the kid leaves right after making it.
  // `visibilitychange` is the last event guaranteed to fire on mobile/tab teardown.
  useEffect(() => {
    const flush = () => {
      if (!pendingSave.current) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      pendingSave.current();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const run = useCallback(async () => {
    if (!projectId || runningRef.current) return;
    runningRef.current = true;
    setError(null);
    setNotice(null);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    pendingSave.current = null;
    try {
      await saveGraph({ projectId, nodes, edges });
      const result = await runAgentAction({ projectId });
      if (result.status !== "answered") setNotice(result.finalMessage);
    } catch (e) {
      setError((e as Error).message);
      await setRunning({ projectId, isRunning: false });
    } finally {
      runningRef.current = false;
    }
  }, [projectId, nodes, edges, saveGraph, runAgentAction, setRunning]);

  const stop = useCallback(async () => {
    if (!projectId) return;
    await setRunning({ projectId, isRunning: false });
  }, [projectId, setRunning]);

  const placeToy = useCallback(
    (type: GridItemType, x: number, y: number) => {
      if (!projectId) return;
      void placeGridItem({ projectId, type, x, y }).catch((e: Error) =>
        setError(e.message),
      );
    },
    [projectId, placeGridItem],
  );

  const removeToy = useCallback(
    (x: number, y: number) => {
      if (!projectId) return;
      void removeGridItem({ projectId, x, y }).catch((e: Error) =>
        setError(e.message),
      );
    },
    [projectId, removeGridItem],
  );

  const reset = useCallback(async () => {
    if (!projectId) return;
    setError(null);
    setNotice(null);
    await resetGrid({ projectId });
  }, [projectId, resetGrid]);

  return {
    projectId,
    nodes,
    edges,
    onGraphChange,
    sprite: (sandbox?.sprite ?? DEFAULT_SPRITE) as Sprite,
    gridItems: (sandbox?.gridItems ?? DEFAULT_GRID_ITEMS) as GridItem[],
    backpack: sandbox?.backpack ?? sandbox?.inventory ?? [],
    avatar: ((nodes.find((n) => n.type === "goalNode")?.data?.avatar as
      | AgentAvatar
      | undefined) ?? "\u{1F916}") as AgentAvatar,
    placeToy,
    removeToy,
    isRunning: sandbox?.isRunning ?? false,
    activeNodeId: sandbox?.activeNodeId,
    logs: logs ?? [],
    error,
    notice,
    run,
    stop,
    reset,
  };
}
