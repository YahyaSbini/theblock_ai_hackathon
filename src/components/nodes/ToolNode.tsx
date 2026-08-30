"use client";

import { Handle, NodeProps, Position, useReactFlow } from "@xyflow/react";
import NodeShell, { NodeHint, NodeSelect } from "./NodeShell";
import { useIsActive } from "@/components/editor/RuntimeContext";
import { BLOCKS, CANVAS_TOOL_OPTIONS, normalizeTool } from "@/lib/blocks";
import type { CanvasToolKind } from "@/lib/types";

const OPTIONS = CANVAS_TOOL_OPTIONS.map((value) => ({
  value,
  label: `${BLOCKS[value].emoji} ${BLOCKS[value].label}`,
}));

export default function ToolNode({ id, data }: NodeProps) {
  const { updateNodeData } = useReactFlow();
  const active = useIsActive(id);
  const tool = normalizeTool<CanvasToolKind>(data.tool, CANVAS_TOOL_OPTIONS);
  const block = BLOCKS[tool];

  return (
    <NodeShell nodeId={id} block={block} active={active}>
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3.5 !w-3.5 !border-2 !bg-white"
        style={{ borderColor: block.border }}
      />
      <NodeSelect
        label="What does this toy do?"
        value={tool}
        options={OPTIONS}
        onChange={(t) => updateNodeData(id, { tool: t })}
      />
      <NodeHint>{block.hint}</NodeHint>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3.5 !w-3.5 !border-2 !bg-white"
        style={{ borderColor: block.border }}
      />
    </NodeShell>
  );
}
