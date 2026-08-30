"use client";

import { Handle, NodeProps, Position, useReactFlow } from "@xyflow/react";
import { Sparkles } from "lucide-react";
import NodeShell, { ACCENTS, NodeField } from "./NodeShell";
import { useIsActive } from "@/components/editor/RuntimeContext";
import type { GoalNodeData } from "@/lib/types";

export default function GoalNode({ id, data }: NodeProps) {
  const { updateNodeData } = useReactFlow();
  const active = useIsActive(id);
  const d = data as GoalNodeData;

  return (
    <NodeShell
      nodeId={id}
      accent={ACCENTS.goal}
      icon={<Sparkles size={12} />}
      label="Agent Brain"
      active={active}
    >
      <NodeField
        label="Agent Name"
        value={d.agentName ?? ""}
        placeholder="Bloop"
        onChange={(agentName) => updateNodeData(id, { agentName })}
      />
      <NodeField
        label="Personality"
        value={d.persona ?? ""}
        placeholder="A curious, cheerful explorer"
        multiline
        onChange={(persona) => updateNodeData(id, { persona })}
      />
      <NodeField
        label="Mission"
        value={d.primaryGoal ?? ""}
        placeholder="Find the key and open the door"
        multiline
        onChange={(primaryGoal) => updateNodeData(id, { primaryGoal })}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-[1.5px] !border-[#F59E0B] !bg-white"
      />
    </NodeShell>
  );
}
