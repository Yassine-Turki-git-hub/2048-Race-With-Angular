import {
  Board,
  createRng,
  createStartingBoard,
  Direction,
  hasMoves,
  maxTileValue,
  playMove,
  RandomFn,
} from './board';
import { chooseAiDirection, Difficulty } from './ai';

export type MatchOutcome = 'ongoing' | 'player' | 'opponent' | 'tie';

export interface MatchState {
  playerBoard: Board;
  opponentBoard: Board;
  playerScore: number;
  opponentScore: number;
  playerStuck: boolean;
  opponentStuck: boolean;
  goal: number;
  difficulty: Difficulty;
  turn: number;
  outcome: MatchOutcome;
  random: RandomFn;
}

export function createMatch(
  goal: number,
  difficulty: Difficulty,
  seed: number = Date.now(),
): MatchState {
  const random = createRng(seed);
  const sharedStart = createStartingBoard(random);

  return {
    playerBoard: cloneBoard(sharedStart),
    opponentBoard: cloneBoard(sharedStart),
    playerScore: 0,
    opponentScore: 0,
    playerStuck: false,
    opponentStuck: false,
    goal,
    difficulty,
    turn: 0,
    outcome: 'ongoing',
    random,
  };
}

export function playTurn(state: MatchState, playerDir: Direction): MatchState {
  if (state.outcome !== 'ongoing') return state;

  let playerBoard = state.playerBoard;
  let playerScore = state.playerScore;
  let playerReachedGoal = false;
  let playerStuck = state.playerStuck;

  if (!playerStuck) {
    const pRes = playMove(playerBoard, playerDir, state.goal, state.random);
    if (!pRes.moved) {
      // No-op: stop the turn here; opponent does not move
      return state;
    }
    playerBoard = pRes.board;
    playerScore += pRes.scoreGained;
    playerReachedGoal = pRes.reachedGoal;
    playerStuck = pRes.stuck;
  }

  let opponentBoard = state.opponentBoard;
  let opponentScore = state.opponentScore;
  let opponentReachedGoal = false;
  let opponentStuck = state.opponentStuck;

  if (!opponentStuck) {
    const aiDir = chooseAiDirection(opponentBoard, state.difficulty, state.goal, state.random);
    if (aiDir) {
      const oRes = playMove(opponentBoard, aiDir, state.goal, state.random);
      opponentBoard = oRes.board;
      opponentScore += oRes.scoreGained;
      opponentReachedGoal = oRes.reachedGoal;
      opponentStuck = oRes.stuck;
    } else {
      opponentStuck = true;
    }
  }

  let outcome: MatchOutcome = 'ongoing';
  if (playerReachedGoal && opponentReachedGoal) {
    outcome = 'tie';
  } else if (playerReachedGoal) {
    outcome = 'player';
  } else if (opponentReachedGoal) {
    outcome = 'opponent';
  } else if (playerStuck && opponentStuck) {
    outcome = 'tie';
  }

  return {
    ...state,
    playerBoard,
    opponentBoard,
    playerScore,
    opponentScore,
    playerStuck,
    opponentStuck,
    turn: state.turn + 1,
    outcome,
  };
}

export function matchSummary(state: MatchState) {
  return {
    goal: state.goal,
    difficulty: state.difficulty,
    result: state.outcome,
    playerScore: state.playerScore,
    opponentScore: state.opponentScore,
    playerMaxTile: maxTileValue(state.playerBoard),
    opponentMaxTile: maxTileValue(state.opponentBoard),
  };
}

function cloneBoard(board: Board): Board {
  return {
    size: board.size,
    cells: board.cells.map((col) =>
      col.map((tile) =>
        tile ? { ...tile, previousPosition: null, mergedFrom: null } : null,
      ),
    ),
  };
}