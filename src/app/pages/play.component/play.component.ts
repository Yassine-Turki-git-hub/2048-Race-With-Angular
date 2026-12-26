import { Component, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Board, Direction, maxTileValue } from '../../game/board';
import { Difficulty } from '../../game/ai';
import { matchSummary } from '../../game/match';
import { MatchService } from '../../game/match.service';
import { AuthService } from '../../auth/auth.service';

@Component({
  imports: [CommonModule, FormsModule, RouterLink],
  selector: 'app-play.component',
  styleUrl: './play.component.css',
  templateUrl: './play.component.html',
  standalone: true
})
export class PlayComponent {
  readonly match = inject(MatchService);
  readonly auth = inject(AuthService);

  readonly rows = [0, 1, 2, 3];
  readonly cols = [0, 1, 2, 3];

  selectedGoal = 2048;
  selectedDifficulty: Difficulty = 'medium';

  private touchStartX: number | null = null;
  private touchStartY: number | null = null;

  startMatch(): void {
    this.match.start(this.selectedGoal, this.selectedDifficulty);
  }

  maxTile(board: Board): number {
    return maxTileValue(board);
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!this.match.state()) return;

    const key = event.key.toLowerCase();
    if (key === 'r') {
      this.match.reset();
      return;
    }

    const map: Record<string, Direction> = {
      arrowup: 'up',
      w: 'up',
      k: 'up',
      arrowright: 'right',
      d: 'right',
      l: 'right',
      arrowdown: 'down',
      s: 'down',
      j: 'down',
      arrowleft: 'left',
      a: 'left',
      h: 'left',
    };

    const dir = map[key];
    if (!dir) return;

    event.preventDefault();
    this.handleMove(dir);
  }

  onTouchStart(event: TouchEvent): void {
    if (event.touches.length > 1) return;
    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
  }

  onTouchEnd(event: TouchEvent): void {
    if (this.touchStartX === null || this.touchStartY === null) return;
    const dx = event.changedTouches[0].clientX - this.touchStartX;
    const dy = event.changedTouches[0].clientY - this.touchStartY;
    this.touchStartX = null;
    this.touchStartY = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) <= 10) return;

    const dir: Direction =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.handleMove(dir);
  }

  private handleMove(dir: Direction): void {
    const next = this.match.move(dir);
    if (next && next.outcome !== 'ongoing' && this.auth.user()) {
      void this.auth.saveMatch(matchSummary(next));
    }
  }

  tileClass(value: number | null): string {
    const map: Record<number, string> = {
      2: 'bg-stone-200 text-stone-800',
      4: 'bg-amber-100 text-stone-800',
      8: 'bg-orange-300 text-white',
      16: 'bg-orange-400 text-white',
      32: 'bg-orange-500 text-white',
      64: 'bg-red-500 text-white',
      128: 'bg-yellow-400 text-white',
      256: 'bg-yellow-500 text-white',
      512: 'bg-yellow-600 text-white',
      1024: 'bg-amber-500 text-white',
      2048: 'bg-amber-600 text-white',
    };
    return value ? map[value] ?? 'bg-stone-900 text-white' : 'bg-stone-300/60';
  }
}
