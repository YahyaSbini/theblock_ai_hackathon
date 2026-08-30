"use client";

import { useState } from "react";
import SpeechBubble from "./SpeechBubble";
import ToyDrawer from "./ToyDrawer";
import { TOYS } from "@/lib/toys";
import {
  GRID_SIZE,
  type AgentAvatar,
  type GridItem,
  type GridItemType,
  type Sprite,
} from "@/lib/types";

const FACING_ROTATION = { up: 0, right: 90, down: 180, left: 270 } as const;

export default function GameGrid({
  sprite,
  gridItems,
  avatar,
  isRunning,
  onPlaceToy,
  onRemoveToy,
}: {
  sprite: Sprite;
  gridItems: GridItem[];
  avatar: AgentAvatar;
  isRunning: boolean;
  onPlaceToy: (type: GridItemType, x: number, y: number) => void;
  onRemoveToy: (x: number, y: number) => void;
}) {
  const [selectedToy, setSelectedToy] = useState<GridItemType | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const cells = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => ({
    x: i % GRID_SIZE,
    y: Math.floor(i / GRID_SIZE),
  }));

  const dropToy = (type: GridItemType, x: number, y: number) => {
    if (sprite.x === x && sprite.y === y) return;
    onPlaceToy(type, x, y);
  };

  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3">
      <ToyDrawer selected={selectedToy} onSelect={setSelectedToy} />

      <p className="text-center text-[12px] text-[#64748B]">
        {selectedToy
          ? `Tap a tile to drop the ${TOYS[selectedToy].label.toLowerCase()} — tap a toy again to take it back.`
          : "Drag a toy from the drawer onto the board, or tap one to pick it up."}
      </p>

      <div
        className="bg-white p-3"
        style={{ border: "2px solid #E8E5DF", borderRadius: "24px" }}
      >
        <div
          className="relative grid aspect-square w-full gap-1.5"
          style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
        >
          {cells.map(({ x, y }) => {
            const item = gridItems.find((g) => g.x === x && g.y === y);
            const toy = item ? TOYS[item.type] : null;
            const hasSprite = sprite.x === x && sprite.y === y;
            const key = `${x}-${y}`;

            return (
              <button
                key={key}
                type="button"
                aria-label={
                  item
                    ? `${toy?.label} at column ${x + 1}, row ${y + 1}`
                    : `Empty tile at column ${x + 1}, row ${y + 1}`
                }
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "copy";
                  setHovered(key);
                }}
                onDragLeave={() => setHovered((h) => (h === key ? null : h))}
                onDrop={(e) => {
                  e.preventDefault();
                  setHovered(null);
                  const type = e.dataTransfer.getData(
                    "text/loopi-toy",
                  ) as GridItemType;
                  if (type in TOYS) dropToy(type, x, y);
                }}
                onClick={() => {
                  if (item) onRemoveToy(x, y);
                  else if (selectedToy) dropToy(selectedToy, x, y);
                }}
                className="relative flex items-center justify-center rounded-2xl transition-colors hover:bg-[#E5E2DC]"
                style={{
                  background:
                    hovered === key ? "#E5E2DC" : (toy?.bg ?? "#F0EEE9"),
                  border: `2px solid ${toy?.border ?? "transparent"}`,
                  boxShadow: "inset 0 -2px 0 rgba(30,41,59,0.04)",
                }}
              >
                {toy && (
                  <span
                    aria-hidden
                    className="loopi-pop text-[clamp(14px,3.4vw,24px)] leading-none"
                  >
                    {toy.emoji}
                  </span>
                )}
                {hasSprite && (
                  <>
                    {sprite.speechText && (
                      <SpeechBubble
                        text={sprite.speechText}
                        placement={y <= 1 ? "bottom" : "top"}
                        align={
                          x <= 1
                            ? "left"
                            : x >= GRID_SIZE - 2
                              ? "right"
                              : "center"
                        }
                      />
                    )}
                    <div
                      className={`absolute inset-0.5 flex items-center justify-center rounded-full border-2 border-[#C7D2FE] bg-white ${
                        isRunning ? "loopi-active" : "loopi-bob"
                      }`}
                    >
                      <span
                        aria-hidden
                        className="text-[clamp(14px,3.4vw,24px)] leading-none"
                      >
                        {avatar}
                      </span>
                      <span
                        aria-hidden
                        className="absolute -bottom-1 text-[9px] leading-none text-[#6366F1]"
                        style={{
                          transform: `rotate(${FACING_ROTATION[sprite.facing]}deg)`,
                        }}
                      >
                        ▲
                      </span>
                    </div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
