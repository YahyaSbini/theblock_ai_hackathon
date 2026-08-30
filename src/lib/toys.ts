import type { GridItemType } from "./types";

export interface ToyStyle {
  emoji: string;
  label: string;
  hint: string;
  bg: string;
  border: string;
}

/** Everything a kid can drop on the board, in drawer order. */
export const TOYS: Record<GridItemType, ToyStyle> = {
  house: {
    emoji: "🏠",
    label: "House",
    hint: "Home sweet home",
    bg: "#F3E8FF",
    border: "#C084FC",
  },
  car: {
    emoji: "🚗",
    label: "Car",
    hint: "A speedy ride",
    bg: "#FFE4E6",
    border: "#FB7185",
  },
  pizza: {
    emoji: "🍕",
    label: "Snack",
    hint: "Yummy power-up",
    bg: "#FFEDD5",
    border: "#FB923C",
  },
  key: {
    emoji: "🔑",
    label: "Gold Key",
    hint: "Opens the door",
    bg: "#FEF3C7",
    border: "#F59E0B",
  },
  pipe: {
    emoji: "🚧",
    label: "Road Cone",
    hint: "Nobody can pass",
    bg: "#FFE4E6",
    border: "#FDA4AF",
  },
  gem: {
    emoji: "💎",
    label: "Gem",
    hint: "Shiny treasure",
    bg: "#E0F2FE",
    border: "#38BDF8",
  },
  door: {
    emoji: "🚪",
    label: "Door",
    hint: "Needs the gold key",
    bg: "#DCFCE7",
    border: "#4ADE80",
  },
  obstacle: {
    emoji: "🚧",
    label: "Road Cone",
    hint: "Nobody can pass",
    bg: "#FFE4E6",
    border: "#FDA4AF",
  },
};

/** The stamps offered in the drawer; `obstacle` is legacy-only. */
export const DRAWER_TOYS: GridItemType[] = [
  "house",
  "car",
  "pizza",
  "key",
  "pipe",
  "gem",
  "door",
];

export const BLOCKING_TOYS: GridItemType[] = ["pipe", "obstacle"];
