export const GRID_SIZE = 8;

export type Facing = "up" | "down" | "left" | "right";

export interface GridItem {
  id: string;
  type: "key" | "door" | "gem" | "obstacle";
  x: number;
  y: number;
}

const DELTA: Record<Facing, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

const clamp = (n: number) => Math.max(0, Math.min(GRID_SIZE - 1, n));

/** Walks up to `steps` tiles, stopping at walls and board edges. */
export function walk(
  from: { x: number; y: number },
  direction: Facing,
  steps: number,
  gridItems: GridItem[],
): { x: number; y: number; blocked: boolean; travelled: number } {
  const { dx, dy } = DELTA[direction];
  const walls = new Set(
    gridItems.filter((i) => i.type === "obstacle").map((i) => `${i.x},${i.y}`),
  );

  let { x, y } = from;
  let travelled = 0;
  let blocked = false;

  for (let i = 0; i < Math.max(0, Math.min(steps, GRID_SIZE)); i++) {
    const nx = clamp(x + dx);
    const ny = clamp(y + dy);
    if ((nx === x && ny === y) || walls.has(`${nx},${ny}`)) {
      blocked = true;
      break;
    }
    x = nx;
    y = ny;
    travelled++;
  }

  return { x, y, blocked, travelled };
}

/** Human-readable report of the 8 tiles around the sprite. */
export function describeSurroundings(
  sprite: { x: number; y: number; facing: Facing },
  gridItems: GridItem[],
  inventory: string[],
): string {
  const lines: string[] = [
    `You are at (${sprite.x}, ${sprite.y}) facing ${sprite.facing} on an ${GRID_SIZE}x${GRID_SIZE} board.`,
  ];

  for (const dir of Object.keys(DELTA) as Facing[]) {
    const { dx, dy } = DELTA[dir];
    const nx = sprite.x + dx;
    const ny = sprite.y + dy;
    if (nx < 0 || ny < 0 || nx >= GRID_SIZE || ny >= GRID_SIZE) {
      lines.push(`- ${dir}: edge of the board`);
      continue;
    }
    const item = gridItems.find((i) => i.x === nx && i.y === ny);
    lines.push(`- ${dir}: ${item ? item.type : "empty tile"}`);
  }

  const visible = gridItems
    .filter((i) => i.type !== "obstacle")
    .map((i) => `${i.type} at (${i.x}, ${i.y})`)
    .join(", ");
  lines.push(`Things on the board: ${visible || "nothing"}.`);
  lines.push(`Backpack: ${inventory.length ? inventory.join(", ") : "empty"}.`);

  return lines.join("\n");
}

/** Item standing on the sprite's tile, if any. */
export function itemAt(
  position: { x: number; y: number },
  gridItems: GridItem[],
): GridItem | undefined {
  return gridItems.find((i) => i.x === position.x && i.y === position.y);
}
