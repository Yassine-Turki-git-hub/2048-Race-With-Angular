import { Board, playMove, RandomFn, Tile } from './board';

function tile(x: number, value: number): Tile {
  return { x, y: 0, value, previousPosition: null, mergedFrom: null };
}

function row(values: (number | null)[]): Board {
  const cells: (Tile | null)[][] = [[], [], [], []];
  values.forEach((value, x) => {
    cells[x][0] = value === null ? null : tile(x, value);
    for (let y = 1; y < 4; y++) cells[x][y] = null;
  });
  return { size: 4, cells };
}

function topRow(board: Board): (number | null)[] {
  return board.cells.map((column) => column[0]?.value ?? null);
}

function countTiles(board: Board): number {
  let count = 0;
  for (const column of board.cells) {
    for (const cell of column) {
      if (cell) count++;
    }
  }
  return count;
}

const random: RandomFn = () => 0;

describe('playMove', () => {
  it('merges two separated 2s to the left', () => {
    const start = row([2, null, 2, null]);
    const result = playMove(start, 'left', 2048, random);
    expect(topRow(result.board)).toEqual([4, null, null, null]);
    expect(result.scoreGained).toBe(4);
    expect(countTiles(result.board)).toBe(2);
  });

  it('merges a full row of 2s into two 4s', () => {
    const start = row([2, 2, 2, 2]);
    const result = playMove(start, 'left', 2048, random);
    expect(topRow(result.board)).toEqual([4, 4, null, null]);
    expect(result.scoreGained).toBe(8);
    expect(countTiles(result.board)).toBe(3);
  });

  it('does not merge the new 4 again in the same move', () => {
    const start = row([4, 2, 2, null]);
    const result = playMove(start, 'left', 2048, random);
    expect(topRow(result.board)).toEqual([4, 4, null, null]);
    expect(result.scoreGained).toBe(4);
    expect(countTiles(result.board)).toBe(3);
  });

  it('slides a 4 past a fresh merge', () => {
    const start = row([2, 2, 4, null]);
    const result = playMove(start, 'left', 2048, random);
    expect(topRow(result.board)).toEqual([4, 4, null, null]);
    expect(result.scoreGained).toBe(4);
    expect(countTiles(result.board)).toBe(3);
  });

  it('ignores a move that changes nothing', () => {
    const start = row([2, null, null, null]);
    const result = playMove(start, 'left', 2048, random);
    expect(result.moved).toBe(false);
    expect(result.scoreGained).toBe(0);
    expect(topRow(result.board)).toEqual([2, null, null, null]);
    expect(countTiles(result.board)).toBe(1);
  });
});