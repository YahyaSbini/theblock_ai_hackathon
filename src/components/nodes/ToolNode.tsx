"use client";

import { Handle, NodeProps, Position, useReactFlow } from "@xyflow/react";
import { Footprints } from "lucide-react";
import NodeShell, { ACCENTS, NodeSelect } from "./NodeShell";
import { useIsActive } from "@/components/editor/RuntimeContext";
import type { CanvasToolKind, CanvasToolNodeData } from "@/lib/types";

const OPTIONS: { value: CanvasToolKind; label: string }[] = [
  { value: "move_sprite", label: "Move" },
  { value: "check_surroundings", label: "Inspect Area" },
  { value: "speak", label: "Say Something" },
];

const DESCRIPTIONS: Record<CanvasToolKind, string> = {
  move_sprite: "Walks the sprite a few tiles in one direction.",
  check_surroundings: "Looks around and reports nearby tiles.",
  speak: "Shows a speech bubble on the board.",
};

export default function ToolNode({ id, data }: NodeProps) {
  const { updateNodeData } = useReactFlow();
  const active = useIsActive(id);
  const tool = ((data as CanvasToolNodeData).tool ??
    "move_sprite") as CanvasToolKind;

  return (
    <NodeShell
      nodeId={id}
      accent={ACCENTS.canvas}
      icon={<Footprints size={12} />}
      label="Board Action"
      active={active}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-[1.5px] !border-[#22C55E] !bg-white"
      />
      <NodeSelect
        label="Action"
        value={tool}
        options={OPTIONS}
        onChange={(t) => updateNodeData(id, { tool: t })}
      />
      <p className="mt-2 text-[11px] leading-snug text-[#64748B]">
        {DESCRIPTIONS[tool]}
      </p>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-[1.5px] !border-[#22C55E] !bg-white"
      />
    </NodeShell>
  );
}
