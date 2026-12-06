// Two-phase search (Kociemba's algorithm), strengthened the way min2phase
// strengthens it: phase 1 is not stopped at its first solution. Solutions of
// phase 1 are enumerated in increasing depth, each is completed by an
// exact-depth phase-2 search, and the hunt continues while a fixed node
// budget lasts, so the answer is usually several moves shorter than the
// first complete solution. The same search is run on six views of the cube
// (three choices of the U/D axis, each also inverted) and the shortest
// result wins.
//
// Determinism: the budget counts search nodes, never the clock, and every
// loop runs in a fixed order, so two runs on the same input agree byte for
// byte.

import {
  ROTATION_OPS, applyMoves, conjugate, fromFacelets, inverseCubie,
  unconjugateMove,
} from './cube.ts';
import type { Cubie } from './cube.ts';
import {
  PHASE2_MOVES, N_SLICE, N_SLICEPERM, SLICE_SOLVED,
  getTwist, getFlip, getSlice, getCornerPerm, getEdgePerm, getSlicePerm,
} from './tables.ts';
import type { Tables } from './tables.ts';

class BudgetOut extends Error {}
class AttemptOut extends Error {}

/** Concatenates two move sequences, cancelling/merging same-face neighbours. */
export function mergeMoves(seq: number[]): number[] {
  const faces: number[] = [];
  const turns: number[] = [];
  for (const m of seq) {
    const face = (m / 3) | 0;
    const q = (m % 3) + 1;
    const top = faces.length - 1;
    if (top >= 0 && faces[top] === face) {
      const sum = (turns[top] + q) % 4;
      if (sum === 0) {
        faces.pop();
        turns.pop();
      } else {
        turns[top] = sum;
      }
    } else {
      faces.push(face);
      turns.push(q);
    }
  }
  return faces.map((f, i) => f * 3 + (turns[i] - 1));
}

/** The move sequence that undoes the given one. */
export function invertMoves(seq: number[]): number[] {
  const out: number[] = [];
  for (let i = seq.length - 1; i >= 0; i--) {
    out.push(((seq[i] / 3) | 0) * 3 + (2 - (seq[i] % 3)));
  }
  return out;
}

interface Search {
  t: Tables;
  nodes: number;
  budget: number;
  /** Node allowance for one phase-2 completion attempt (see tryPhase2). */
  attemptCap: number;
  /** Node count when the current phase-2 attempt started. */
  attemptStart: number;
  best: number[];
  bestLen: number;
}

function dfs2(s: Search, cp: number, ep: number, sp: number, depth: number, lastFace: number, path: number[]): boolean {
  if (depth === 0) return cp === 0 && ep === 0 && sp === 0;
  const t = s.t;
  const h = Math.max(
    t.pruneCornerSlice[cp * N_SLICEPERM + sp],
    t.pruneEdgeSlice[ep * N_SLICEPERM + sp],
  );
  if (h > depth) return false;
  if (++s.nodes > s.budget) throw new BudgetOut();
  if (s.nodes - s.attemptStart > s.attemptCap) throw new AttemptOut();
  for (const m of PHASE2_MOVES) {
    const face = (m / 3) | 0;
    if (face === lastFace) continue;
    if (lastFace >= 0 && face % 3 === lastFace % 3 && face < lastFace) continue;
    path.push(m);
    const ok = dfs2(
      s,
      t.cornerMove[cp * 18 + m],
      t.edgeMove[ep * 18 + m],
      t.slicePermMove[sp * 18 + m],
      depth - 1, face, path,
    );
    if (ok) return true;
    path.pop();
  }
  return false;
}

/** Tries to complete a phase-1 prefix (already applied to `after`) within the current best. */
function tryPhase2(s: Search, start: Cubie, prefix: number[]): void {
  const t = s.t;
  const after = applyMoves(start, prefix);
  const cp = getCornerPerm(after.cp);
  const ep = getEdgePerm(after.ep);
  const sp = getSlicePerm(after.ep);
  const h2 = Math.max(
    t.pruneCornerSlice[cp * N_SLICEPERM + sp],
    t.pruneEdgeSlice[ep * N_SLICEPERM + sp],
  );
  const d1 = prefix.length;
  const path: number[] = [];
  // A completion only counts when its total is strictly below the current
  // best, so d2 stays under bestLen - d1. (A boundary merge can still shave
  // a move off a completion of exactly that total when it is recorded.)
  // One bad phase-1 solution can hide a very deep phase 2 whose failing
  // searches would eat the whole budget, so each attempt is capped: past
  // the cap this prefix is abandoned and the enumeration moves on.
  s.attemptStart = s.nodes;
  try {
    for (let d2 = h2; d1 + d2 < s.bestLen; d2++) {
      path.length = 0;
      if (dfs2(s, cp, ep, sp, d2, -1, path)) {
        const merged = mergeMoves(prefix.concat(path));
        if (merged.length < s.bestLen) {
          s.bestLen = merged.length;
          s.best = merged;
        }
        return;
      }
    }
  } catch (e) {
    if (!(e instanceof AttemptOut)) throw e;
  }
}

function dfs1(
  s: Search, start: Cubie,
  tw: number, fl: number, sl: number,
  depth: number, lastFace: number, path: number[],
): void {
  if (depth === 0) {
    if (tw === 0 && fl === 0 && sl === SLICE_SOLVED) tryPhase2(s, start, path);
    return;
  }
  const t = s.t;
  const h = Math.max(
    t.pruneTwistSlice[tw * N_SLICE + sl],
    t.pruneFlipSlice[fl * N_SLICE + sl],
  );
  if (h > depth) return;
  if (++s.nodes > s.budget) throw new BudgetOut();
  for (let m = 0; m < 18; m++) {
    const face = (m / 3) | 0;
    if (face === lastFace) continue;
    if (lastFace >= 0 && face % 3 === lastFace % 3 && face < lastFace) continue;
    path.push(m);
    dfs1(
      s, start,
      t.twistMove[tw * 18 + m],
      t.flipMove[fl * 18 + m],
      t.sliceMove[sl * 18 + m],
      depth - 1, face, path,
    );
    path.pop();
  }
}

/**
 * Searches one view of a cube for a solution shorter than `cap`, spending at
 * most `budget` nodes. Returns the best move list found (or null) and the
 * nodes actually used.
 */
function solveView(
  t: Tables, cube: Cubie, cap: number, budget: number, attemptCap: number,
): { moves: number[] | null; nodes: number } {
  const s: Search = { t, nodes: 0, budget, attemptCap, attemptStart: 0, best: [], bestLen: cap };
  const tw = getTwist(cube.co);
  const fl = getFlip(cube.eo);
  const sl = getSlice(cube.ep);
  const h1 = Math.max(
    t.pruneTwistSlice[tw * N_SLICE + sl],
    t.pruneFlipSlice[fl * N_SLICE + sl],
  );
  const path: number[] = [];
  try {
    for (let d1 = h1; d1 < s.bestLen && d1 <= 13; d1++) {
      dfs1(s, cube, tw, fl, sl, d1, -1, path);
    }
  } catch (e) {
    if (!(e instanceof BudgetOut)) throw e;
  }
  return { moves: s.bestLen === cap ? null : s.best, nodes: s.nodes };
}

export interface SolveOptions {
  /** Nodes for the quick first pass over all six views. */
  quickNodes: number;
  /** Phase-2 attempt cap during the quick pass. */
  quickAttempt: number;
  /** Phase-2 attempt cap during the improvement pass. */
  improveAttempt: number;
  /** Cap on nodes one view may spend in the improvement pass. */
  improveNodes: number;
  /** Total node budget for one cube, quick pass included. */
  totalNodes: number;
}

export const DEFAULT_OPTIONS: SolveOptions = {
  quickNodes: 40000,
  quickAttempt: 20000,
  improveAttempt: 120000,
  improveNodes: 400000,
  totalNodes: 1800000,
};

/**
 * Solves one cube given as a facelet string. Returns a move list in the
 * original frame, or null when the string names no cube.
 */
export function solveCube(t: Tables, facelets: string, opts: SolveOptions = DEFAULT_OPTIONS): number[] | null {
  // The six views, in a fixed order: (axis, inverted?). An axis view is the
  // conjugation R^-1 * C * R; its solutions translate back move by move.
  interface View { cube: Cubie; rot: number; inv: boolean }
  const parsed = fromFacelets(facelets);
  if (parsed === null) return null;
  const views: View[] = [];
  for (let r = 0; r < ROTATION_OPS.length; r++) {
    const view = conjugate(parsed, r);
    views.push({ cube: view, rot: r, inv: false });
    views.push({ cube: inverseCubie(view), rot: r, inv: true });
  }

  let best: number[] | null = null;
  let bestLen = 23; // accept at most 22 in the quick pass
  let spent = 0;
  const quick: { view: View; len: number }[] = [];

  for (const view of views) {
    const { moves, nodes } = solveView(t, view.cube, bestLen, opts.quickNodes, opts.quickAttempt);
    spent += nodes;
    if (moves !== null) {
      const back = mapBack(moves, view.rot, view.inv);
      quick.push({ view, len: back.length });
      if (back.length < bestLen) {
        bestLen = back.length;
        best = back;
      }
    } else {
      quick.push({ view, len: Number.POSITIVE_INFINITY });
    }
  }

  // Improvement pass: the most promising views first, each hunting for a
  // solution strictly shorter than the best so far.
  const order = quick
    .map((q, i) => ({ q, i }))
    .sort((a, b) => a.q.len - b.q.len || a.i - b.i);
  for (const { q } of order) {
    if (bestLen <= 14) break; // at par's floor already; cannot do better here
    const remaining = Math.min(opts.improveNodes, opts.totalNodes - spent);
    if (remaining <= 0) break;
    const { moves, nodes } = solveView(t, q.view.cube, bestLen, remaining, opts.improveAttempt);
    spent += nodes;
    if (moves !== null) {
      const back = mapBack(moves, q.view.rot, q.view.inv);
      if (back.length < bestLen) {
        bestLen = back.length;
        best = back;
      }
    }
  }
  return best;
}

function mapBack(moves: number[], rot: number, inv: boolean): number[] {
  const seq = inv ? invertMoves(moves) : moves;
  if (rot === 0) return seq;
  return seq.map((m) => unconjugateMove(m, rot));
}
