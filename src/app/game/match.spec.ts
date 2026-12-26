import { Board, createRng, Tile } from './board';
import { MatchState, playTurn } from './match';

function boardWith(tiles: [number, number, number][]): Board {
  const cells: (Tile | null)[][] = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => null),
  );
  for (const [x, y, value] of tiles) {
    cells[x][y] = { x, y, value, previousPosition: null, mergedFrom: null };
  }
  return { size: 4, cells };
}

describe('playTurn', () => {
  it('ends in a tie when both boards reach the goal on the same turn', () => {
    const startBoard = boardWith([
      [0, 0, 512],
      [1, 0, 512],
    ]);

    const state: MatchState = {
      playerBoard: startBoard,
      opponentBoard: startBoard,
      playerScore: 0,
      opponentScore: 0,
      playerStuck: false,
      opponentStuck: false,
      goal: 1024,
      difficulty: 'easy',
      turn: 0,
      outcome: 'ongoing',
      random: createRng(1),
    };

    const next = playTurn(state, 'left');
    expect(next.outcome).toBe('tie');
  });
});