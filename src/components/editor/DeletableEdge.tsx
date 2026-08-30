"use client";

import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from "@xyflow/react";
import { X } from "lucide-react";
import { useGraphEditing } from "./RuntimeContext";

export default function DeletableEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
}: EdgeProps) {
  const { deleteEdge } = useGraphEditing();
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} style={style} />
      {deleteEdge && (
        <EdgeLabelRenderer>
          <button
            type="button"
            aria-label="Remove connection"
            title="Remove connection"
            onPointerDown={(e) => {
              e.stopPropagation();
              deleteEdge(id);
            }}
            onClick={() => deleteEdge(id)}
            className="nodrag nopan pointer-events-auto flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-[#EBECEF] bg-white text-[#94A3B8] opacity-90 transition hover:border-[#FECACA] hover:text-[#B91C1C] hover:opacity-100 focus-visible:opacity-100"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
          >
            <X size={11} />
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
