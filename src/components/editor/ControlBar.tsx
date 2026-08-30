"use client";

import { Loader2, Play, Plus, RotateCcw, Square } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ControlBarProps {
  isRunning: boolean;
  onRun: () => void;
  onStop: () => void;
  onReset: () => void;
  onAddNode: (type: "goalNode" | "canvasToolNode" | "webToolNode") => void;
}

const PILL =
  "inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-[13px] font-semibold transition hover:scale-[1.03] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100";

export default function ControlBar({
  isRunning,
  onRun,
  onStop,
  onReset,
  onAddNode,
}: ControlBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b-2 border-[#E8E5DF] bg-white px-4 py-3">
      <span className="mr-1 text-[15px] font-bold text-[#1E293B]">
        🪀 Loopi
      </span>

      <button
        className={cn(PILL, "border-[#F59E0B] bg-[#FEF3C7] text-[#78350F]")}
        onClick={() => onAddNode("goalNode")}
      >
        <Plus size={13} /> 🧠 Brain
      </button>
      <button
        className={cn(PILL, "border-[#FB7185] bg-[#FFE4E6] text-[#881337]")}
        onClick={() => onAddNode("canvasToolNode")}
      >
        <Plus size={13} /> 🚗 Toy
      </button>
      <button
        className={cn(PILL, "border-[#38BDF8] bg-[#E0F2FE] text-[#0369A1]")}
        onClick={() => onAddNode("webToolNode")}
      >
        <Plus size={13} /> 📱 Phone
      </button>

      <div className="ml-auto flex items-center gap-2">
        {isRunning && (
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6366F1]">
            <Loader2 size={13} className="animate-spin" />
            Thinking…
          </span>
        )}
        <button
          className={cn(PILL, "border-[#6366F1] bg-[#6366F1] text-white")}
          onClick={onRun}
          disabled={isRunning}
        >
          <Play size={13} /> Run Agent
        </button>
        <button
          className={cn(PILL, "border-[#E8E5DF] bg-white text-[#64748B]")}
          onClick={onStop}
          disabled={!isRunning}
        >
          <Square size={13} /> Stop
        </button>
        <button
          className={cn(PILL, "border-[#E8E5DF] bg-white text-[#64748B]")}
          onClick={onReset}
        >
          <RotateCcw size={13} /> Reset
        </button>
      </div>
    </div>
  );
}
