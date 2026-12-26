// src/app/auth/auth.service.ts
import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface MatchRecord {
  goal: number;
  difficulty: string;
  result: string;
  playerScore: number;
  opponentScore: number;
  playerMaxTile: number;
  opponentMaxTile: number;
  playedAt: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  readonly loaded = signal(false);

  constructor(private http: HttpClient) {}

  async loadMe(): Promise<void> {
    try {
      const user = await firstValueFrom(this.http.get<User | null>('/api/me'));
      this.user.set(user);
    } catch {
      this.user.set(null);
    } finally {
      this.loaded.set(true);
    }
  }

  async register(displayName: string, email: string, password: string): Promise<void> {
    const user = await firstValueFrom(
      this.http.post<User>('/api/register', { displayName, email, password }),
    );
    this.user.set(user);
  }

  async login(email: string, password: string): Promise<void> {
    const user = await firstValueFrom(
      this.http.post<User>('/api/login', { email, password }),
    );
    this.user.set(user);
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post('/api/logout', {}));
    this.user.set(null);
  }

  async saveMatch(record: Omit<MatchRecord, 'playedAt'>): Promise<void> {
    if (!this.user()) return;
    await firstValueFrom(this.http.post('/api/matches', record));
  }

  async getMyMatches(): Promise<MatchRecord[]> {
    return firstValueFrom(this.http.get<MatchRecord[]>('/api/matches'));
  }
}