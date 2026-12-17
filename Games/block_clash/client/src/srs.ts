import type { PieceKind } from "./types";

export const PIECE_KINDS: readonly PieceKind[] = ["I", "O", "T", "S", "Z", "J", "L"];

export const PIECE_COLORS: Record<PieceKind | "G", string> = {
  I: "#00d2ff",
  O: "#ffd32a",
  T: "#a55eea",
  S: "#2ed573",
  Z: "#ff4757",
  J: "#3742fa",
  L: "#ffa502",
  G: "#6c7484"
};

type Matrix = number[][];

const BASE_SHAPES: Record<PieceKind, Matrix> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  O: [
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ]
};

function rotateCw(mat: Matrix): Matrix {
  const n = mat.length;
  const out: Matrix = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const targetRow = out[x];
      if (targetRow) targetRow[n - 1 - y] = mat[y]?.[x] ?? 0;
    }
  }
  return out;
}

const ROTATED_CACHE: Record<PieceKind, [Matrix, Matrix, Matrix, Matrix]> = (() => {
  const map = {} as Record<PieceKind, [Matrix, Matrix, Matrix, Matrix]>;
  for (const kind of PIECE_KINDS) {
    const r0 = BASE_SHAPES[kind];
    const r1 = kind === "O" ? r0 : rotateCw(r0);
    const r2 = kind === "O" ? r0 : rotateCw(r1);
    const r3 = kind === "O" ? r0 : rotateCw(r2);
    map[kind] = [r0, r1, r2, r3];
  }
  return map;
})();

export function getShape(kind: PieceKind, rot: 0 | 1 | 2 | 3): Matrix {
  return ROTATED_CACHE[kind][rot];
}

export function getCells(kind: PieceKind, rot: 0 | 1 | 2 | 3): Array<[number, number]> {
  const mat = getShape(kind, rot);
  const cells: Array<[number, number]> = [];
  for (let y = 0; y < mat.length; y++) {
    const row = mat[y];
    if (!row) continue;
    for (let x = 0; x < row.length; x++) {
      if (row[x]) cells.push([x, y]);
    }
  }
  return cells;
}

// SRS Kick tables: key is `${from}->${to}`
const JLSTZ_KICKS: Record<string, Array<[number, number]>> = {
  "0->1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "1->0": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "1->2": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "2->1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "2->3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "3->2": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "3->0": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "0->3": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
};

const I_KICKS: Record<string, Array<[number, number]>> = {
  "0->1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "1->0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "1->2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  "2->1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "2->3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "3->2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "3->0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "0->3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
};

export function getWallKicks(kind: PieceKind, from: 0 | 1 | 2 | 3, to: 0 | 1 | 2 | 3): Array<[number, number]> {
  if (kind === "O") return [[0, 0]];
  const key = `${from}->${to}`;
  if ((from + 2) % 4 === to) {
    return [[0, 0], [0, -1], [1, 0], [-1, 0], [0, 1]];
  }
  const table = kind === "I" ? I_KICKS : JLSTZ_KICKS;
  return table[key] ?? [[0, 0]];
}

export function createBag(): PieceKind[] {
  const bag = [...PIECE_KINDS];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = bag[i]!;
    bag[i] = bag[j]!;
    bag[j] = tmp;
  }
  return bag;
}
