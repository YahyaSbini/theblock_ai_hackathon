"use client";

import { Handle, NodeProps, Position, useReactFlow } from "@xyflow/react";
import { Globe } from "lucide-react";
import NodeShell, { ACCENTS, NodeSelect } from "./NodeShell";
import { useIsActive } from "@/components/editor/RuntimeContext";
import type { WebToolKind, WebToolNodeData } from "@/lib/types";

const OPTIONS: { value: WebToolKind; label: string }[] = [
  { value: "search_web", label: "Search Web" },
  { value: "read_webpage", label: "Read URL" },
];

const DESCRIPTIONS: Record<WebToolKind, string> = {
  search_web: "Looks up a question on the web.",
  read_webpage: "Reads a page and returns clean text.",
};

export default function WebToolNode({ id, data }: NodeProps) {
  const { updateNodeData } = useReactFlow();
  const active = useIsActive(id);
  const tool = ((data as WebToolNodeData).tool ?? "search_web") as WebToolKind;

  return (
    <NodeShell
      nodeId={id}
      accent={ACCENTS.web}
      icon={<Globe size={12} />}
      label="Web Sense"
      active={active}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-[1.5px] !border-[#38BDF8] !bg-white"
      />
      <NodeSelect
        label="Capability"
        value={tool}
        options={OPTIONS}
        onChange={(t) => updateNodeData(id, { tool: t })}
      />
      <p className="mt-2 text-[11px] leading-snug text-[#64748B]">
        {DESCRIPTIONS[tool]}
        <span className="ml-1 text-[#0369A1]">Powered by Context.dev</span>
      </p>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-[1.5px] !border-[#38BDF8] !bg-white"
      />
    </NodeShell>
  );
}
