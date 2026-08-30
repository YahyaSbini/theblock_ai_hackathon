"use client";

import { BrickWall, DoorClosed, Gem, KeyRound } from "lucide-react";
import SpeechBubble from "./SpeechBubble";
import { GRID_SIZE, type GridItem, type Sprite } from "@/lib/types";

const ITEM_STYLE = {
  key: { icon: KeyRound, bg: "#FEF3C7", color: "#92400E" },
  door: { icon: DoorClosed, bg: "#E0F2FE", color: "#0369A1" },
  gem: { icon: Gem, bg: "#DCFCE7", color: "#166534" },
  obstacle: { icon: BrickWall, bg: "#EBECEF", color: "#64748B" },
} as const;

const FACING_ROTATION = { up: 0, right: 90, down: 180, left: 270 } as const;

export default function GameGrid({
  sprite,
  gridItems,
  isRunning,
}: {
  sprite: Sprite;
  gridItems: GridItem[];
  isRunning: boolean;
}) {
  const cells = Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, i) => ({
    x: i % GRID_SIZE,
    y: Math.floor(i / GRID_SIZE),
  }));

  return (
    <div
      className="mx-auto w-full max-w-[520px] bg-white p-3"
      style={{ border: "1.5px solid #EBECEF", borderRadius: "16px" }}
    >
      <div
        className="relative grid aspect-square w-full gap-1"
        style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
      >
        {cells.map(({ x, y }) => {
          const item = gridItems.find((g) => g.x === x && g.y === y);
          const style = item ? ITEM_STYLE[item.type] : null;
          const Icon = style?.icon;
          const hasSprite = sprite.x === x && sprite.y === y;

          return (
            <div
              key={`${x}-${y}`}
              className="relative flex items-center justify-center rounded-[10px]"
              style={{ background: style?.bg ?? "#F9F9FB" }}
            >
              {Icon && style && <Icon size={18} color={style.color} />}
              {hasSprite && (
                <>
                  {sprite.speechText && (
                    <SpeechBubble
                      text={sprite.speechText}
                      placement={y <= 1 ? "bottom" : "top"}
                      align={
                        x <= 1 ? "left" : x >= GRID_SIZE - 2 ? "right" : "center"
                      }
                    />
                  )}
                  <div
                    className={`absolute inset-1 flex items-center justify-center rounded-full bg-[#6366F1] text-white transition-transform ${
                      isRunning ? "loopi-active" : ""
                    }`}
                    style={{
                      transform: `rotate(${FACING_ROTATION[sprite.facing]}deg)`,
                    }}
                  >
                    <span className="text-[13px] leading-none">▲</span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
