export const GRID_SIZE = 8;

export type Facing = "up" | "down" | "left" | "right";

export type GridItemType =
  | "house"
  | "car"
  | "pizza"
  | "key"
  | "pipe"
  | "gem"
  | "door"
  | "obstacle";

export interface GridItem {
  id: string;
  type: GridItemType;
  x: number;
  y: number;
}

/** Toys the agent can pick up and carry in its backpack. */
export const COLLECTIBLE_TYPES: GridItemType[] = [
  "key",
  "gem",
  "pizza",
  "car",
];

export const BLOCKING_TYPES: GridItemType[] = ["pipe", "obstacle"];

export const isBlocking = (type: GridItemType) =>
  BLOCKING_TYPES.includes(type);

export const isCollectible = (type: GridItemType) =>
  COLLECTIBLE_TYPES.includes(type);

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
    gridItems.filter((i) => isBlocking(i.type)).map((i) => `${i.x},${i.y}`),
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
  backpack: string[],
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
    .filter((i) => !isBlocking(i.type))
    .map((i) => `${i.type} at (${i.x}, ${i.y})`)
    .join(", ");
  lines.push(`Things on the board: ${visible || "nothing"}.`);
  lines.push(`Backpack: ${backpack.length ? backpack.join(", ") : "empty"}.`);

  return lines.join("\n");
}

/** Item standing on the sprite's tile, if any. */
export function itemAt(
  position: { x: number; y: number },
  gridItems: GridItem[],
): GridItem | undefined {
  return gridItems.find((i) => i.x === position.x && i.y === position.y);
}

/** The house tile the agent treats as home base. */
export function homeTile(gridItems: GridItem[]): GridItem | undefined {
  return gridItems.find((i) => i.type === "house");
}

/** Straight-line path home, one axis at a time, stopping at whatever blocks it. */
export function routeTo(
  from: { x: number; y: number },
  target: { x: number; y: number },
  gridItems: GridItem[],
): { x: number; y: number; facing: Facing; arrived: boolean } {
  let { x, y } = from;
  let facing: Facing = "right";

  const legs: { direction: Facing; steps: number }[] = [
    {
      direction: target.x >= x ? "right" : "left",
      steps: Math.abs(target.x - x),
    },
    { direction: target.y >= y ? "down" : "up", steps: Math.abs(target.y - y) },
  ];

  for (const leg of legs) {
    if (leg.steps === 0) continue;
    facing = leg.direction;
    const result = walk({ x, y }, leg.direction, leg.steps, gridItems);
    x = result.x;
    y = result.y;
    if (result.blocked) break;
  }

  return { x, y, facing, arrived: x === target.x && y === target.y };
}
