import { Injectable, signal } from '@angular/core';
import { Direction } from './board';
import { Difficulty } from './ai';
import { createMatch, MatchState, playTurn } from './match';

@Injectable({ providedIn: 'root' })
export class MatchService {
  readonly state = signal<MatchState | null>(null);

  start(goal: number, difficulty: Difficulty): void {
    this.state.set(createMatch(goal, difficulty));
  }

  move(direction: Direction): MatchState | null {
    const current = this.state();
    if (!current || current.outcome !== 'ongoing') return null;

    const next = playTurn(current, direction);
    this.state.set(next);
    return next;
  }

  reset(): void {
    this.state.set(null);
  }
}