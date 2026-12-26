import { availableCells, Board, Direction, playMove, RandomFn } from './board';

export type Difficulty = 'easy' | 'medium' | 'hard';

const DIRECTIONS: Direction[] = ['up', 'right', 'down', 'left'];

export function chooseAiDirection(
  board: Board,
  difficulty: Difficulty,
  goal: number,
  random: RandomFn,
): Direction | null {
  const legal = DIRECTIONS.filter((dir) => playMove(board, dir, goal, random).moved);
  if (legal.length === 0) return null;

  if (difficulty === 'easy') {
    return legal[Math.floor(random() * legal.length)];
  }

  if (difficulty === 'medium') {
    let bestDir = legal[0];
    let bestScore = -1;
    let bestEmpty = -1;

    for (const dir of legal) {
      const res = playMove(board, dir, goal, () => 0);
      const empty = availableCells(res.board).length;
      if (
        res.scoreGained > bestScore ||
        (res.scoreGained === bestScore && empty > bestEmpty)
      ) {
        bestScore = res.scoreGained;
        bestEmpty = empty;
        bestDir = dir;
      }
    }
    return bestDir;
  }

  // Hard: expectimax search (~3 plies)
  let bestDir = legal[0];
  let bestValue = -Infinity;

  for (const dir of legal) {
    const res = slideOnly(board, dir, goal);
    if (!res.moved) continue;
    const value = expectimax(res.board, 2, false, goal);
    if (value > bestValue) {
      bestValue = value;
      bestDir = dir;
    }
  }
  return bestDir;
}

function slideOnly(board: Board, dir: Direction, goal: number) {
  // Use a deterministic dummy RNG just to evaluate; we strip the spawn below
  return playMove(board, dir, goal, () => 0);
}

function expectimax(board: Board, depth: number, isMax: boolean, goal: number): number {
  if (depth === 0) return evaluateBoard(board, goal);

  if (isMax) {
    let maxVal = -Infinity;
    let movedAny = false;
    for (const dir of DIRECTIONS) {
      const res = playMove(board, dir, goal, () => 0);
      if (!res.moved) continue;
      movedAny = true;
      const val = expectimax(res.board, depth - 1, false, goal);
      if (val > maxVal) maxVal = val;
    }
    return movedAny ? maxVal : evaluateBoard(board, goal) - 1000;
  }

  const open = availableCells(board);
  if (open.length === 0) return evaluateBoard(board, goal);

  // Sample up to 4 empty cells to keep the browser snappy
  const sample = open.slice(0, 4);
  let total = 0;

  for (const spot of sample) {
    for (const [val, weight] of [
      [2, 0.9],
      [4, 0.1],
    ] as const) {
      const copy: Board = {
        size: board.size,
        cells: board.cells.map((col) => col.map((t) => (t ? { ...t } : null))),
      };
      copy.cells[spot.x][spot.y] = {
        x: spot.x,
        y: spot.y,
        value: val,
        previousPosition: null,
        mergedFrom: null,
      };
      total += weight * expectimax(copy, depth - 1, true, goal);
    }
  }

  return total / sample.length;
}

function evaluateBoard(board: Board, goal: number): number {
  const emptyCount = availableCells(board).length;
  let maxVal = 0;
  let cornerBonus = 0;
  let smoothness = 0;

  for (let x = 0; x < board.size; x++) {
    for (let y = 0; y < board.size; y++) {
      const tile = board.cells[x][y];
      if (!tile) continue;
      const v = tile.value;
      if (v > maxVal) maxVal = v;
      if (v >= goal) return 1_000_000;

      // Bias high tiles toward the top-left corner (0, 0)
      const weight = (board.size - x) * (board.size - y);
      cornerBonus += v * weight;

      const right = board.cells[x + 1]?.[y];
      if (right) smoothness -= Math.abs(v - right.value);
      const down = board.cells[x]?.[y + 1];
      if (down) smoothness -= Math.abs(v - down.value);
    }
  }

  return emptyCount * 100 + cornerBonus * 2 + smoothness * 0.5 + maxVal * 4;
}