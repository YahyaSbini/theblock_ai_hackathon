"use client";

import { useCallback } from "react";
import type { Node } from "@xyflow/react";

import ControlBar from "@/components/editor/ControlBar";
import FlowWorkspace from "@/components/editor/FlowWorkspace";
import GameGrid from "@/components/canvas/GameGrid";
import ExecutionTrace from "@/components/editor/ExecutionTrace";
import { useLoopiProject } from "@/hooks/useLoopiProject";
import type { LoopiNodeType } from "@/lib/types";

const NEW_NODE_DATA: Record<LoopiNodeType, Record<string, unknown>> = {
  goalNode: { agentName: "", persona: "", primaryGoal: "" },
  canvasToolNode: { tool: "move_sprite" },
  webToolNode: { tool: "search_web" },
};

export default function StudioPage() {
  const {
    nodes,
    edges,
    onGraphChange,
    sprite,
    gridItems,
    inventory,
    isRunning,
    activeNodeId,
    logs,
    error,
    notice,
    run,
    stop,
    reset,
  } = useLoopiProject();

  const onAddNode = useCallback(
    (type: LoopiNodeType) => {
      const node: Node = {
        id: `${type}-${Date.now()}`,
        type,
        position: { x: 120 + nodes.length * 24, y: 620 },
        data: { ...NEW_NODE_DATA[type] },
      };
      onGraphChange([...nodes, node], edges);
    },
    [nodes, edges, onGraphChange],
  );

  return (
    <main className="flex h-dvh flex-col bg-[#F9F9FB]">
      <ControlBar
        isRunning={isRunning}
        onRun={() => void run()}
        onStop={() => void stop()}
        onReset={() => void reset()}
        onAddNode={onAddNode}
      />

      {error && (
        <div className="border-b-[1.5px] border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-[12px] text-[#B91C1C]">
          {error}
        </div>
      )}

      {!error && notice && (
        <div className="border-b-[1.5px] border-[#FDE68A] bg-[#FFFBEB] px-4 py-2 text-[12px] text-[#92400E]">
          {notice}
        </div>
      )}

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
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-[15px] font-bold text-[#1E293B]">Playground</h2>
              <p className="text-[12px] text-[#64748B]">
                Watch your agent move around the board in real time.
              </p>
            </div>
            <div className="text-right text-[11px] text-[#64748B]">
              Backpack: {inventory.length ? inventory.join(", ") : "empty"}
            </div>
          </div>

          <GameGrid sprite={sprite} gridItems={gridItems} isRunning={isRunning} />

          <ExecutionTrace logs={logs} />
        </section>
      </div>
    </main>
  );
}
