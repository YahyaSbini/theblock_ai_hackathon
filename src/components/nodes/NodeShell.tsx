"use client";

import { ReactNode } from "react";
import { X } from "lucide-react";
import { useGraphEditing } from "@/components/editor/RuntimeContext";
import { cn } from "@/lib/utils";

export interface NodeAccent {
  bg: string;
  border: string;
  text: string;
}

export const ACCENTS = {
  goal: { bg: "#FEF3C7", border: "#F59E0B", text: "#92400E" },
  canvas: { bg: "#DCFCE7", border: "#22C55E", text: "#166534" },
  web: { bg: "#E0F2FE", border: "#38BDF8", text: "#0369A1" },
} satisfies Record<string, NodeAccent>;

export default function NodeShell({
  nodeId,
  accent,
  icon,
  label,
  active,
  children,
  className,
}: {
  nodeId: string;
  accent: NodeAccent;
  icon: ReactNode;
  label: string;
  active?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { deleteNode } = useGraphEditing();

  return (
    <div
      className={cn(
        "group relative w-[236px] bg-white p-3 transition-shadow",
        active ? "loopi-active" : "shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        className,
      )}
      style={{
        border: "1.5px solid #EBECEF",
        borderRadius: "16px",
      }}
    >
      <div
        className="mb-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold tracking-wide"
        style={{
          background: accent.bg,
          color: accent.text,
          border: `1.5px solid ${accent.border}`,
          borderRadius: "9999px",
        }}
      >
        {icon}
        {label}
      </div>
      {deleteNode && (
        <button
          type="button"
          aria-label={`Remove ${label} block`}
          title={`Remove ${label} block`}
          onPointerDown={(e) => {
            e.stopPropagation();
            deleteNode(nodeId);
          }}
          onClick={() => deleteNode(nodeId)}
          className="nodrag nopan absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] border-[#EBECEF] bg-white text-[#94A3B8] opacity-0 transition group-hover:opacity-100 hover:border-[#FECACA] hover:text-[#B91C1C] focus-visible:opacity-100"
        >
          <X size={12} />
        </button>
      )}
      {children}
    </div>
  );
}

export function NodeField({
  label,
  value,
  placeholder,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  const shared =
    "nodrag w-full rounded-[10px] border border-[#EBECEF] bg-[#F9F9FB] px-2 py-1.5 text-[12px] text-[#1E293B] outline-none placeholder:text-[#94A3B8] focus:border-[#C7D2FE]";
  return (
    <label className="mb-2 block last:mb-0">
      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-[#64748B]">
        {label}
      </span>
      {multiline ? (
        <textarea
          rows={2}
          className={cn(shared, "resize-none")}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={shared}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

export function NodeSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-[#64748B]">
        {label}
      </span>
      <select
        className="nodrag w-full rounded-[10px] border border-[#EBECEF] bg-[#F9F9FB] px-2 py-1.5 text-[12px] text-[#1E293B] outline-none focus:border-[#C7D2FE]"
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
