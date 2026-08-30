"use client";

import type { GridItemType } from "@/lib/types";
import { DRAWER_TOYS, TOYS } from "@/lib/toys";

export default function ToyDrawer({
  selected,
  onSelect,
}: {
  selected: GridItemType | null;
  onSelect: (toy: GridItemType | null) => void;
}) {
  return (
    <div
      className="sticky top-0 z-10 flex gap-2 overflow-x-auto bg-white p-3"
      style={{ border: "2px solid #E8E5DF", borderRadius: "24px" }}
    >
      {DRAWER_TOYS.map((toy) => {
        const style = TOYS[toy];
        const isSelected = selected === toy;
        return (
          <button
            key={toy}
            type="button"
            draggable
            aria-pressed={isSelected}
            title={`${style.label} — ${style.hint}`}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/loopi-toy", toy);
              e.dataTransfer.effectAllowed = "copy";
            }}
            onClick={() => onSelect(isSelected ? null : toy)}
            className="flex min-w-[64px] flex-col items-center gap-0.5 rounded-2xl border-2 px-2 py-1.5 transition hover:scale-105 active:scale-95"
            style={{
              background: isSelected ? style.bg : "#FAF8F5",
              borderColor: isSelected ? style.border : "#E8E5DF",
              cursor: "grab",
            }}
          >
            <span aria-hidden className="text-[22px] leading-none">
              {style.emoji}
            </span>
            <span className="text-[11px] font-semibold text-[#64748B]">
              {style.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
