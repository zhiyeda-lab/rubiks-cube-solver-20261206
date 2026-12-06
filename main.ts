// Entry point: answers every instance of a set in one run.
//
// For each directory <id> under the input directory, reads <id>/cube.txt (a
// 54-letter facelet string), solves the cube with the two-phase search in
// solve.ts, and writes the move string to <id>/solution.txt under the output
// directory, creating directories as needed. Input and output directories
// default to /input and /output and can be overridden with the
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR environment variables for local
// runs on the practice set.
//
// The search budgets are node counts, never wall-clock readings, so two
// executions on the same set write byte-identical outputs.

import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { moveName } from './cube.ts';
import { buildTables } from './tables.ts';
import { solveCube } from './solve.ts';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const tables = buildTables();

// Instances are the directories of the input dir, in sorted order; anything
// else that happens to sit there is not an instance and is left alone.
const ids = readdirSync(inputDir)
  .filter((name) => statSync(join(inputDir, name)).isDirectory())
  .sort();

for (const id of ids) {
  const facelets = readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(tables, facelets);
  mkdirSync(join(outputDir, id), { recursive: true });
  const text = moves === null ? '' : moves.map(moveName).join(' ');
  writeFileSync(join(outputDir, id, 'solution.txt'), text + '\n');
}
