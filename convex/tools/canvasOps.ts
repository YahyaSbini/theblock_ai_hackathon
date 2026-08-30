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

const key = (x: number, y: number) => `${x},${y}`;

/** Shortest walkable path to the target, or the closest reachable tile to it. */
export function findPath(
  from: { x: number; y: number },
  target: { x: number; y: number },
  gridItems: GridItem[],
): { x: number; y: number }[] {
  const walls = new Set(
    gridItems.filter((i) => isBlocking(i.type)).map((i) => key(i.x, i.y)),
  );

  const cameFrom = new Map<string, string | null>([[key(from.x, from.y), null]]);
  const queue: { x: number; y: number }[] = [{ x: from.x, y: from.y }];
  let closest = { x: from.x, y: from.y };
  let closestDistance =
    Math.abs(from.x - target.x) + Math.abs(from.y - target.y);

  while (queue.length) {
    const current = queue.shift()!;
    if (current.x === target.x && current.y === target.y) {
      closest = current;
      break;
    }
    for (const dir of Object.keys(DELTA) as Facing[]) {
      const nx = current.x + DELTA[dir].dx;
      const ny = current.y + DELTA[dir].dy;
      if (nx < 0 || ny < 0 || nx >= GRID_SIZE || ny >= GRID_SIZE) continue;
      if (walls.has(key(nx, ny)) || cameFrom.has(key(nx, ny))) continue;
      cameFrom.set(key(nx, ny), key(current.x, current.y));
      queue.push({ x: nx, y: ny });
      const distance = Math.abs(nx - target.x) + Math.abs(ny - target.y);
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = { x: nx, y: ny };
      }
    }
  }

  const path: { x: number; y: number }[] = [];
  let cursor: string | null = key(closest.x, closest.y);
  while (cursor && cursor !== key(from.x, from.y)) {
    const [cx, cy] = cursor.split(",").map(Number);
    path.unshift({ x: cx, y: cy });
    cursor = cameFrom.get(cursor) ?? null;
  }
  return path;
}

/** Walks around road cones toward the target, ending as close to it as possible. */
export function routeTo(
  from: { x: number; y: number },
  target: { x: number; y: number },
  gridItems: GridItem[],
): {
  x: number;
  y: number;
  facing: Facing;
  arrived: boolean;
  path: { x: number; y: number }[];
} {
  const path = findPath(from, target, gridItems);
  const last = path[path.length - 1] ?? { x: from.x, y: from.y };
  const previous = path.length > 1 ? path[path.length - 2] : from;

  let facing: Facing = "right";
  for (const dir of Object.keys(DELTA) as Facing[]) {
    if (
      previous.x + DELTA[dir].dx === last.x &&
      previous.y + DELTA[dir].dy === last.y
    ) {
      facing = dir;
    }
  }

  return {
    x: last.x,
    y: last.y,
    facing,
    arrived: last.x === target.x && last.y === target.y,
    path,
  };
}
