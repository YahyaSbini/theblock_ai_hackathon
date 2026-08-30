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
  goalNode: { agentName: "", avatar: "🤖", persona: "", primaryGoal: "" },
  canvasToolNode: { tool: "use_car" },
  webToolNode: { tool: "call_web_friend" },
};

export default function StudioPage() {
  const {
    nodes,
    edges,
    onGraphChange,
    sprite,
    gridItems,
    backpack,
    avatar,
    placeToy,
    removeToy,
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
    <main className="flex h-dvh flex-col bg-[#FAF8F5]">
      <ControlBar
        isRunning={isRunning}
        onRun={() => void run()}
        onStop={() => void stop()}
        onReset={() => void reset()}
        onAddNode={onAddNode}
      />

      {error && (
        <div className="border-b-2 border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-[12px] text-[#B91C1C]">
          {error}
        </div>
      )}

      {!error && notice && (
        <div className="border-b-2 border-[#FDE68A] bg-[#FFFBEB] px-4 py-2 text-[12px] text-[#92400E]">
          {notice}
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section className="min-h-[380px] flex-1 border-b-2 border-[#E8E5DF] lg:border-b-0 lg:border-r-2">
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
              <h2 className="text-[16px] font-bold text-[#1E293B]">
                Playground
              </h2>
              <p className="text-[12px] text-[#64748B]">
                Watch your buddy zoom around the board in real time.
              </p>
            </div>
            <div className="rounded-full border-2 border-[#E8E5DF] bg-white px-3 py-1 text-right text-[11px] text-[#64748B]">
              🎒 {backpack.length ? backpack.join(", ") : "empty"}
            </div>
          </div>

          <GameGrid
            sprite={sprite}
            gridItems={gridItems}
            avatar={avatar}
            isRunning={isRunning}
            onPlaceToy={placeToy}
            onRemoveToy={removeToy}
          />

          <ExecutionTrace logs={logs} />
        </section>
      </div>
    </main>
  );
}
