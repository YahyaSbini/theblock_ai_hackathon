"use client";

import { ReactNode } from "react";
import { X } from "lucide-react";
import { useGraphEditing } from "@/components/editor/RuntimeContext";
import type { BlockStyle } from "@/lib/blocks";
import { cn } from "@/lib/utils";

export default function NodeShell({
  nodeId,
  block,
  active,
  children,
  className,
}: {
  nodeId: string;
  block: BlockStyle;
  active?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { deleteNode } = useGraphEditing();

  return (
    <div
      className={cn(
        "group relative w-[248px] bg-white p-4 transition-shadow",
        active ? "loopi-active" : "shadow-[0_2px_6px_rgba(30,41,59,0.05)]",
        className,
      )}
      style={{
        border: `2px solid ${active ? block.border : "#E8E5DF"}`,
        borderRadius: "24px",
      }}
    >
      <div
        className="mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold"
        style={{
          background: block.bg,
          color: block.text,
          border: `2px solid ${block.border}`,
        }}
      >
        <span aria-hidden className="text-[16px] leading-none">
          {block.emoji}
        </span>
        {block.label}
      </div>
      {deleteNode && (
        <button
          type="button"
          aria-label={`Remove ${block.label} block`}
          title={`Remove ${block.label} block`}
          onPointerDown={(e) => {
            e.stopPropagation();
            deleteNode(nodeId);
          }}
          onClick={() => deleteNode(nodeId)}
          className="nodrag nopan absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#E8E5DF] bg-white text-[#94A3B8] opacity-0 transition group-hover:opacity-100 hover:border-[#FECACA] hover:text-[#B91C1C] focus-visible:opacity-100"
        >
          <X size={14} />
        </button>
      )}
      {children}
    </div>
  );
}

export function NodeHint({ children }: { children: ReactNode }) {
  return (
    <p className="mt-2 text-[12px] leading-relaxed text-[#64748B]">{children}</p>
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
    "nodrag w-full rounded-2xl border-2 border-[#E8E5DF] bg-[#FAF8F5] px-3 py-2 text-[13px] text-[#1E293B] outline-none placeholder:text-[#A8A29E] focus:border-[#C084FC]";
  return (
    <label className="mb-3 block last:mb-0">
      <span className="mb-1.5 block text-[12px] font-semibold text-[#64748B]">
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
      <span className="mb-1.5 block text-[12px] font-semibold text-[#64748B]">
        {label}
      </span>
      <select
        className="nodrag w-full rounded-2xl border-2 border-[#E8E5DF] bg-[#FAF8F5] px-3 py-2 text-[13px] text-[#1E293B] outline-none focus:border-[#C084FC]"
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
