"use client";

import { createContext, useContext } from "react";

export const RuntimeContext = createContext<{
  activeNodeId?: string;
  deleteNode?: (nodeId: string) => void;
  deleteEdge?: (edgeId: string) => void;
}>({});

export function useIsActive(nodeId: string) {
  return useContext(RuntimeContext).activeNodeId === nodeId;
}

export function useGraphEditing() {
  const { deleteNode, deleteEdge } = useContext(RuntimeContext);
  return { deleteNode, deleteEdge };
}
