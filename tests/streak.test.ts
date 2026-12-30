import { describe, expect, it } from 'vitest';
import { evaluateStreakState } from '../server/src/services/gamificationService.js';

describe('Timestamp-based Streak & Recovery Engine', () => {
  it('returns broken state when no activities exist', () => {
    const state = evaluateStreakState([], 'UTC', new Date('2026-12-30T12:00:00Z'));
    expect(state.status).toBe('broken');
    expect(state.currentStreak).toBe(0);
    expect(state.growthStage).toBe(0);
  });

  it('tracks consecutive active days and deduplicates same-day logs', () => {
    const now = new Date('2026-12-30T12:00:00Z');
    const dates = [
      new Date('2026-12-28T08:00:00Z'),
      new Date('2026-12-29T09:00:00Z'),
      new Date('2026-12-29T18:00:00Z'), // duplicate day
      new Date('2026-12-30T07:30:00Z'),
    ];
    const state = evaluateStreakState(dates, 'UTC', now);
    expect(state.status).toBe('active');
    expect(state.currentStreak).toBe(3);
    expect(state.longestStreak).toBe(3);
    expect(state.growthStage).toBe(3);
    expect(state.completedToday).toBe(true);
  });

  it('enters grace_period when within the configured 36h recovery window', () => {
    const last = new Date('2026-12-28T10:00:00Z');
    // 24h missed deadline = Dec 29 10:00Z; +36h recovery window = Dec 30 22:00Z
    const now = new Date('2026-12-30T16:00:00Z');
    const state = evaluateStreakState(
      [new Date('2026-12-27T10:00:00Z'), last],
      'UTC',
      now,
      36
    );
    expect(state.status).toBe('grace_period');
    expect(state.currentStreak).toBe(2);
    expect(state.recoveryDeadlineAt).not.toBeNull();
  });

  it('breaks streak after recovery window expires while preserving longestStreak', () => {
    const last = new Date('2026-12-25T10:00:00Z');
    const now = new Date('2026-12-30T12:00:00Z');
    const state = evaluateStreakState(
      [
        new Date('2026-12-22T10:00:00Z'),
        new Date('2026-12-23T10:00:00Z'),
        new Date('2026-12-24T10:00:00Z'),
        last,
      ],
      'UTC',
      now,
      36
    );
    expect(state.status).toBe('broken');
    expect(state.currentStreak).toBe(0);
    expect(state.longestStreak).toBe(4);
  });

  it('respects user timezone when evaluating daily boundaries', () => {
    // 2026-12-30T01:00:00Z is still Dec 29 in America/New_York (UTC-5)
    const now = new Date('2026-12-30T01:00:00Z');
    const dates = [new Date('2026-12-29T18:00:00Z')];
    const state = evaluateStreakState(dates, 'America/New_York', now);
    expect(state.status).toBe('active');
    expect(state.completedToday).toBe(true);
  });
});
