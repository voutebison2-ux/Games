import type { ArenaId, WallBlock } from "./types";

export const ARENA_W = 1200;
export const ARENA_H = 740;

export const TANK_SPAWNS: Array<[number, number]> = [
  [100, 100],
  [ARENA_W - 100, ARENA_H - 100],
  [ARENA_W - 100, 100],
  [100, ARENA_H - 100],
  [ARENA_W / 2, 90],
  [ARENA_W / 2, ARENA_H - 90]
];

export function buildArenaWalls(arena: ArenaId): WallBlock[] {
  const walls: WallBlock[] = [];
  let nextId = 1;
  const add = (x: number, y: number, w: number, h: number, destructible: boolean): void => {
    walls.push({ id: nextId++, x, y, w, h, destructible, hp: destructible ? 2 : 999 });
  };

  // Perimeter steel frame
  add(0, 0, ARENA_W, 24, false);
  add(0, ARENA_H - 24, ARENA_W, 24, false);
  add(0, 24, 24, ARENA_H - 48, false);
  add(ARENA_W - 24, 24, 24, ARENA_H - 48, false);

  if (arena === "courtyard") {
    add(260, 180, 44, 150, false);
    add(ARENA_W - 304, 180, 44, 150, false);
    add(260, ARENA_H - 330, 44, 150, false);
    add(ARENA_W - 304, ARENA_H - 330, 44, 150, false);

    add(540, 320, 120, 100, false);
    add(430, 220, 64, 44, true);
    add(ARENA_W - 494, 220, 64, 44, true);
    add(430, ARENA_H - 264, 64, 44, true);
    add(ARENA_W - 494, ARENA_H - 264, 64, 44, true);
    add(560, 140, 80, 40, true);
    add(560, ARENA_H - 180, 80, 40, true);
  } else if (arena === "labyrinth") {
    add(220, 140, 160, 32, false);
    add(ARENA_W - 380, 140, 160, 32, false);
    add(220, ARENA_H - 172, 160, 32, false);
    add(ARENA_W - 380, ARENA_H - 172, 160, 32, false);

    add(400, 260, 32, 220, false);
    add(ARENA_W - 432, 260, 32, 220, false);

    for (let i = 0; i < 4; i++) {
      add(520 + i * 44, 200, 40, 40, true);
      add(520 + i * 44, ARENA_H - 240, 40, 40, true);
    }
    add(575, 345, 50, 50, true);
  } else {
    // Fortress
    add(310, 220, 110, 36, false);
    add(ARENA_W - 420, 220, 110, 36, false);
    add(310, ARENA_H - 256, 110, 36, false);
    add(ARENA_W - 420, ARENA_H - 256, 110, 36, false);

    add(560, 250, 80, 32, true);
    add(560, ARENA_H - 282, 80, 32, true);
    add(490, 330, 34, 80, false);
    add(ARENA_W - 524, 330, 34, 80, false);
    add(190, 335, 52, 70, true);
    add(ARENA_W - 242, 335, 52, 70, true);
  }
  return walls;
}
