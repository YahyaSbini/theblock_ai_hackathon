"use client";

import { createContext, useContext } from "react";

export const RuntimeContext = createContext<{ activeNodeId?: string }>({});

export function useIsActive(nodeId: string) {
  return useContext(RuntimeContext).activeNodeId === nodeId;
}
