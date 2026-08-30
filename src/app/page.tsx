"use client";

import { useCallback, useState } from "react";
import type { Edge, Node } from "@xyflow/react";

import ControlBar from "@/components/editor/ControlBar";
import FlowWorkspace from "@/components/editor/FlowWorkspace";
import GameGrid from "@/components/canvas/GameGrid";
import {
  DEFAULT_EDGES,
  DEFAULT_GRID_ITEMS,
  DEFAULT_NODES,
  DEFAULT_SPRITE,
} from "@/lib/defaults";
import type { LoopiNodeType } from "@/lib/types";

const NEW_NODE_DATA: Record<LoopiNodeType, Record<string, unknown>> = {
  goalNode: { agentName: "", persona: "", primaryGoal: "" },
  canvasToolNode: { tool: "move_sprite" },
  webToolNode: { tool: "search_web" },
};

export default function StudioPage() {
  const [nodes, setNodes] = useState<Node[]>(DEFAULT_NODES);
  const [edges, setEdges] = useState<Edge[]>(DEFAULT_EDGES);
  const [isRunning, setIsRunning] = useState(false);
  const [activeNodeId, setActiveNodeId] = useState<string | undefined>();

  const onGraphChange = useCallback((next: Node[], nextEdges: Edge[]) => {
    setNodes(next);
    setEdges(nextEdges);
  }, []);

  const onAddNode = useCallback((type: LoopiNodeType) => {
    setNodes((current) => [
      ...current,
      {
        id: `${type}-${Date.now()}`,
        type,
        position: { x: 120 + current.length * 24, y: 480 },
        data: { ...NEW_NODE_DATA[type] },
      },
    ]);
  }, []);

  const onReset = useCallback(() => {
    setIsRunning(false);
    setActiveNodeId(undefined);
  }, []);

  return (
    <main className="flex h-dvh flex-col bg-[#F9F9FB]">
      <ControlBar
        isRunning={isRunning}
        onRun={() => setIsRunning(true)}
        onStop={() => setIsRunning(false)}
        onReset={onReset}
        onAddNode={onAddNode}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section className="min-h-[380px] flex-1 border-b-[1.5px] border-[#EBECEF] lg:border-b-0 lg:border-r-[1.5px]">
          <FlowWorkspace
            nodes={nodes}
            edges={edges}
            activeNodeId={activeNodeId}
            onGraphChange={onGraphChange}
          />
        </section>

        <section className="flex w-full flex-col gap-3 overflow-y-auto p-5 lg:w-[560px]">
          <div>
            <h2 className="text-[15px] font-bold text-[#1E293B]">Playground</h2>
            <p className="text-[12px] text-[#64748B]">
              Watch your agent move around the board in real time.
            </p>
          </div>
          <GameGrid
            sprite={DEFAULT_SPRITE}
            gridItems={DEFAULT_GRID_ITEMS}
            isRunning={isRunning}
          />
        </section>
      </div>
    </main>
  );
}
