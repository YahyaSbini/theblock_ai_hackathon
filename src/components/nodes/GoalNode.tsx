"use client";

import { Handle, NodeProps, Position, useReactFlow } from "@xyflow/react";
import NodeShell, { NodeField } from "./NodeShell";
import { useIsActive } from "@/components/editor/RuntimeContext";
import { BRAIN_STYLE } from "@/lib/blocks";
import type { AgentAvatar, GoalNodeData } from "@/lib/types";

const AVATARS: AgentAvatar[] = ["🤖", "🐱", "🐶", "🚀"];

export default function GoalNode({ id, data }: NodeProps) {
  const { updateNodeData } = useReactFlow();
  const active = useIsActive(id);
  const d = data as GoalNodeData;
  const avatar = d.avatar ?? "🤖";

  return (
    <NodeShell nodeId={id} block={BRAIN_STYLE} active={active}>
      <div className="mb-3">
        <span className="mb-1.5 block text-[12px] font-semibold text-[#64748B]">
          Who do I look like?
        </span>
        <div className="flex gap-2">
          {AVATARS.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`Choose ${option} avatar`}
              aria-pressed={avatar === option}
              onClick={() => updateNodeData(id, { avatar: option })}
              className="nodrag flex h-10 w-10 items-center justify-center rounded-full border-2 bg-white text-[20px] transition hover:scale-105"
              style={{
                borderColor: avatar === option ? "#F59E0B" : "#E8E5DF",
                background: avatar === option ? "#FEF3C7" : "#FFFFFF",
              }}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      <NodeField
        label="What is my name?"
        value={d.agentName ?? ""}
        placeholder="Bloop"
        onChange={(agentName) => updateNodeData(id, { agentName })}
      />
      <NodeField
        label="How do I act?"
        value={d.persona ?? ""}
        placeholder="A curious, cheerful explorer"
        multiline
        onChange={(persona) => updateNodeData(id, { persona })}
      />
      <NodeField
        label="What is my mission?"
        value={d.primaryGoal ?? ""}
        placeholder="Find the key and open the door"
        multiline
        onChange={(primaryGoal) => updateNodeData(id, { primaryGoal })}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3.5 !w-3.5 !border-2 !border-[#F59E0B] !bg-white"
      />
    </NodeShell>
  );
}
