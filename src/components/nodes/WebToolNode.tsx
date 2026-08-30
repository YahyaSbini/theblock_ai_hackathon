"use client";

import { Handle, NodeProps, Position } from "@xyflow/react";
import NodeShell, { NodeHint } from "./NodeShell";
import { useIsActive } from "@/components/editor/RuntimeContext";
import { BLOCKS } from "@/lib/blocks";

const BLOCK = BLOCKS.call_web_friend;

export default function WebToolNode({ id }: NodeProps) {
  const active = useIsActive(id);

  return (
    <NodeShell nodeId={id} block={BLOCK} active={active}>
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3.5 !w-3.5 !border-2 !bg-white"
        style={{ borderColor: BLOCK.border }}
      />
      <p className="text-[13px] font-semibold text-[#1E293B]">
        Call a web friend
      </p>
      <NodeHint>
        {BLOCK.hint}
        <span className="ml-1 text-[#0369A1]">Powered by Context.dev</span>
      </NodeHint>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3.5 !w-3.5 !border-2 !bg-white"
        style={{ borderColor: BLOCK.border }}
      />
    </NodeShell>
  );
}
