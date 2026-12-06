// Cubie model of the 3x3x3 cube, written for this entry.
//
// A cube state is four arrays: corner permutation/orientation (cp, co) and
// edge permutation/orientation (ep, eo). Corners are numbered
//   0 URF, 1 UFL, 2 ULB, 3 UBR, 4 DFR, 5 DLF, 6 DBL, 7 DRB
// and edges
//   0 UR, 1 UF, 2 UL, 3 UB, 4 DR, 5 DF, 6 DL, 7 DB, 8 FR, 9 FL, 10 BL, 11 BR
// which is the numbering the facelet string of cube.txt implies (faces in the
// order U, R, F, D, L, B, nine facelets each, row by row as the face is seen
// from outside). A move is an index face * 3 + power with face in the same
// U, R, F, D, L, B order and power 0, 1, 2 for a clockwise quarter turn, a
// half turn and a counter-clockwise quarter turn (the half-turn metric).
//
// Multiplication is composition on the right: (a * b) applies a, then b, so
//   (a * b).cp[i] = a.cp[b.cp[i]]
//   (a * b).co[i] = a.co[b.cp[i]] + b.co[i]   (mod 3)
// and likewise for edges with mod 2.

export interface Cubie {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

export function solvedCubie(): Cubie {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

export function cloneCubie(a: Cubie): Cubie {
  return { cp: a.cp.slice(), co: a.co.slice(), ep: a.ep.slice(), eo: a.eo.slice() };
}

/** Returns a * b (apply a, then b). */
export function multiply(a: Cubie, b: Cubie): Cubie {
  const cp = new Array<number>(8);
  const co = new Array<number>(8);
  const ep = new Array<number>(12);
  const eo = new Array<number>(12);
  for (let i = 0; i < 8; i++) {
    const from = b.cp[i];
    cp[i] = a.cp[from];
    co[i] = (a.co[from] + b.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    const from = b.ep[i];
    ep[i] = a.ep[from];
    eo[i] = (a.eo[from] + b.eo[i]) % 2;
  }
  return { cp, co, ep, eo };
}

/** The inverse state: applying it after a undoes a. */
export function inverseCubie(a: Cubie): Cubie {
  const cp = new Array<number>(8);
  const co = new Array<number>(8);
  const ep = new Array<number>(12);
  const eo = new Array<number>(12);
  for (let i = 0; i < 8; i++) {
    cp[a.cp[i]] = i;
    co[a.cp[i]] = (3 - a.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    ep[a.ep[i]] = i;
    eo[a.ep[i]] = a.eo[i];
  }
  return { cp, co, ep, eo };
}

export function isSolved(a: Cubie): boolean {
  for (let i = 0; i < 8; i++) if (a.cp[i] !== i || a.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (a.ep[i] !== i || a.eo[i] !== 0) return false;
  return true;
}

// The six clockwise quarter turns as cubie states. These tables are the
// geometry of the cube itself: e.g. a U turn cycles the four top corners
// URF -> UFL -> ULB -> UBR (so the cubie that lands at URF comes from UBR)
// and leaves every orientation untouched, while an F turn twists the four
// corners it moves, and so on.
const QUARTER: Cubie[] = [
  // U
  {
    cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  // R
  {
    cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2],
    ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  // F
  {
    cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0],
    ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  },
  // D
  {
    cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  // L
  {
    cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0],
    ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  // B
  {
    cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1],
    ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
  },
];

/** All 18 moves: MOVES[face * 3 + power], built by composing quarter turns. */
export const MOVES: Cubie[] = (() => {
  const out: Cubie[] = [];
  for (let face = 0; face < 6; face++) {
    const q = QUARTER[face];
    const half = multiply(q, q);
    const ccw = multiply(half, q);
    out.push(q, half, ccw);
  }
  return out;
})();

/** Applies a list of move indices to a state, returning a new state. */
export function applyMoves(a: Cubie, moves: number[]): Cubie {
  let r = cloneCubie(a);
  for (const m of moves) r = multiply(r, MOVES[m]);
  return r;
}

const FACE_LETTERS = 'URFDLB';
const MOVE_SUFFIX = ['', '2', "'"];

/** Move index -> text token ("U", "R2", "F'", ...). */
export function moveName(m: number): string {
  return FACE_LETTERS[(m / 3) | 0] + MOVE_SUFFIX[m % 3];
}

/** Text token -> move index, or -1 when the token is no move. */
export function parseMoveToken(tok: string): number {
  if (tok.length < 1 || tok.length > 2) return -1;
  const face = FACE_LETTERS.indexOf(tok[0]);
  if (face < 0) return -1;
  if (tok.length === 1) return face * 3;
  if (tok[1] === '2') return face * 3 + 1;
  if (tok[1] === "'") return face * 3 + 2;
  return -1;
}

// Facelet positions of every cubie, in the string's own indexing
// (face * 9 + row * 3 + col, faces U, R, F, D, L, B). The first slot of a
// corner is its U- or D-face slot; the first slot of an edge is its U/D-face
// slot when it has one, else its F/B-face slot.
const CORNER_FACELET: number[][] = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_FACELET: number[][] = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLORS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLORS = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

/**
 * Parses a 54-letter facelet string into a cubie state, or returns null when
 * the string names no cube. Centres are not consulted: a corner is identified
 * by the cyclic sequence of its three letters, which also fixes its twist,
 * so the same parser reads a cube whose whole-cube orientation was changed
 * (that is what the solver's axis variants rely on).
 */
export function fromFacelets(s: string): Cubie | null {
  if (s.length !== 54) return null;
  const cp = new Array<number>(8);
  const co = new Array<number>(8);
  const ep = new Array<number>(12);
  const eo = new Array<number>(12);
  for (let i = 0; i < 8; i++) {
    const slots = CORNER_FACELET[i];
    let found = -1;
    let twist = 0;
    for (let j = 0; j < 8 && found < 0; j++) {
      const want = CORNER_COLORS[j];
      for (let k = 0; k < 3; k++) {
        if (
          s[slots[k]] === want[0] &&
          s[slots[(k + 1) % 3]] === want[1] &&
          s[slots[(k + 2) % 3]] === want[2]
        ) {
          found = j;
          twist = k;
          break;
        }
      }
    }
    if (found < 0) return null;
    cp[i] = found;
    co[i] = twist;
  }
  for (let i = 0; i < 12; i++) {
    const slots = EDGE_FACELET[i];
    let found = -1;
    let flip = 0;
    for (let j = 0; j < 12 && found < 0; j++) {
      const want = EDGE_COLORS[j];
      if (s[slots[0]] === want[0] && s[slots[1]] === want[1]) {
        found = j;
        flip = 0;
      } else if (s[slots[0]] === want[1] && s[slots[1]] === want[0]) {
        found = j;
        flip = 1;
      }
    }
    if (found < 0) return null;
    ep[i] = found;
    eo[i] = flip;
  }
  return { cp, co, ep, eo };
}

/** Renders a cubie state back to its 54-letter facelet string. */
export function toFacelets(a: Cubie): string {
  const out = new Array<string>(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACE_LETTERS[i];
  for (let i = 0; i < 8; i++) {
    for (let n = 0; n < 3; n++) {
      out[CORNER_FACELET[i][(n + a.co[i]) % 3]] = CORNER_COLORS[a.cp[i]][n];
    }
  }
  for (let i = 0; i < 12; i++) {
    for (let n = 0; n < 2; n++) {
      out[EDGE_FACELET[i][(n + a.eo[i]) % 2]] = EDGE_COLORS[a.ep[i]][n];
    }
  }
  return out.join('');
}

// Whole-cube rotations, used to solve the same cube with a different pair of
// faces on the U/D axis. A rotation is first handled on the facelet string:
// each facelet slot has a 3D position and an outward normal (x to R, y to U,
// z to F); rotating the cube moves the sticker at (p, n) to (R p, R n), so
// the rotated string's slot i shows the sticker that started at R^-1 applied
// to slot i's (p, n). The string rotation is only used to derive the cubie
// rotation operators below (see RotationOp); moves are never translated at
// the string level.

type Vec = [number, number, number];

// Per face: outward normal, picture-up direction, picture-right direction.
const FACE_FRAME: { n: Vec; u: Vec; v: Vec }[] = [
  { n: [0, 1, 0], u: [0, 0, -1], v: [1, 0, 0] }, // U: picture up is toward B
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, -1] }, // R: picture right is toward B
  { n: [0, 0, 1], u: [0, 1, 0], v: [1, 0, 0] }, // F
  { n: [0, -1, 0], u: [0, 0, 1], v: [1, 0, 0] }, // D: picture up is toward F
  { n: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, // L: picture right is toward F
  { n: [0, 0, -1], u: [0, 1, 0], v: [-1, 0, 0] }, // B: picture right is toward R's side (-x)
];

function slotPosNormal(idx: number): { p: Vec; n: Vec } {
  const face = (idx / 9) | 0;
  const r = ((idx % 9) / 3) | 0;
  const c = idx % 3;
  const fr = FACE_FRAME[face];
  const p: Vec = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    p[k] = fr.n[k] + fr.u[k] * (1 - r) + fr.v[k] * (c - 1);
  }
  return { p, n: fr.n.slice() as Vec };
}

function slotIndex(p: Vec, n: Vec): number {
  for (let i = 0; i < 54; i++) {
    const s = slotPosNormal(i);
    if (
      s.p[0] === p[0] && s.p[1] === p[1] && s.p[2] === p[2] &&
      s.n[0] === n[0] && s.n[1] === n[1] && s.n[2] === n[2]
    ) return i;
  }
  throw new Error('no such facelet slot');
}

export interface Rotation {
  /** rotated[i] = original[perm[i]] */
  perm: number[];
}

function buildRotation(rot: (v: Vec) => Vec, rotInv: (v: Vec) => Vec): Rotation {
  void rot;
  const perm = new Array<number>(54);
  for (let i = 0; i < 54; i++) {
    const { p, n } = slotPosNormal(i);
    perm[i] = slotIndex(rotInv(p), rotInv(n));
  }
  return { perm };
}

/** The three axis choices: identity, tip about the R-L axis, tip about the F-B axis. */
export const ROTATIONS: Rotation[] = [
  buildRotation(
    (v) => v.slice() as Vec,
    (v) => v.slice() as Vec,
  ),
  buildRotation(
    ([x, y, z]) => [x, -z, y],
    ([x, y, z]) => [x, z, -y],
  ),
  buildRotation(
    ([x, y, z]) => [-y, x, z],
    ([x, y, z]) => [y, -x, z],
  ),
];

/** Applies a rotation to a facelet string. */
export function rotateFacelets(s: string, rot: Rotation): string {
  const out = new Array<string>(54);
  for (let i = 0; i < 54; i++) out[i] = s[rot.perm[i]];
  return out.join('');
}

const SOLVED_FACELETS = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';

/**
 * A whole-cube rotation as a cubie operator, plus the move translation the
 * solver needs. Solving the same cube with a different pair of faces on the
 * U/D axis is conjugation: with R the rotation operator, the rotated view is
 * C' = R^-1 * C * R, and a solution S' of C' translates back to the solution
 * R * S' * R^-1 of C, move by move (conjugation distributes over products,
 * and the conjugate of a face turn is a face turn).
 *
 * The operator R is the state the facelet parser reads off the rotated
 * solved string: rotating the solved cube's string and parsing it back
 * (centres are not consulted) yields exactly the operator with
 * parse(rotate(str(C))) = R * (R^-1 * C * R) for every state C, which the
 * tests for this module verify against random states. conjMove[m] is the
 * index of the move R * MOVES[m] * R^-1, found by comparing cubie states.
 */
export interface RotationOp {
  /** The rotation operator R. */
  op: Cubie;
  /** R^-1. */
  inv: Cubie;
  /** conjMove[m] = index of R * MOVES[m] * R^-1. */
  conjMove: number[];
}

function buildRotationOp(rot: Rotation): RotationOp {
  const op = fromFacelets(rotateFacelets(SOLVED_FACELETS, rot));
  if (op === null) throw new Error('rotated solved cube does not parse');
  const inv = inverseCubie(op);
  const conjMove = new Array<number>(18);
  for (let m = 0; m < 18; m++) {
    const target = multiply(multiply(op, MOVES[m]), inv);
    let found = -1;
    for (let n = 0; n < 18; n++) {
      const cand = MOVES[n];
      if (
        cand.cp.every((v, i) => v === target.cp[i]) &&
        cand.co.every((v, i) => v === target.co[i]) &&
        cand.ep.every((v, i) => v === target.ep[i]) &&
        cand.eo.every((v, i) => v === target.eo[i])
      ) {
        found = n;
        break;
      }
    }
    if (found < 0) throw new Error('conjugate of a move is not a move');
    conjMove[m] = found;
  }
  return { op, inv, conjMove };
}

/** The three axis choices as cubie operators (index 0 is the identity). */
export const ROTATION_OPS: RotationOp[] = ROTATIONS.map(buildRotationOp);

/** The cube C seen with rotation k's axis choice: R^-1 * C * R. */
export function conjugate(a: Cubie, k: number): Cubie {
  if (k === 0) return cloneCubie(a);
  const { op, inv } = ROTATION_OPS[k];
  return multiply(multiply(inv, a), op);
}

/** Maps a move made in rotation k's frame back to the original frame. */
export function unconjugateMove(m: number, k: number): number {
  return ROTATION_OPS[k].conjMove[m];
}
