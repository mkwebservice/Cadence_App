import { describe, expect, it } from 'vitest';
import {
  getLogCompletionRatio,
  getWeeklyQuotaProgress,
  isHabitScheduledOnDate,
  isLogCompleted,
} from '../domain/schedule';
import { getWeekDates } from '../domain/dates';
import { Habit, HabitLog } from '../types/habit';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    title: 'Test Habit',
    description: '',
    categoryId: 'cat_health',
    trackingType: 'boolean',
    targetValue: 1,
    schedule: { type: 'daily' },
    goalStatement: '',
    goalTargetPercent: 80,
    archived: false,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    deletedAt: null,
    ...overrides,
  };
}

function makeLog(habitId: string, date: string, value: number, completed?: boolean): HabitLog {
  return {
    id: `${habitId}_${date}`,
    habitId,
    date,
    value,
    completed: completed ?? value >= 1,
    updatedAt: '2026-12-01T00:00:00Z',
    deletedAt: null,
  };
}

describe('schedule rules', () => {
  it('handles daily schedules', () => {
    const habit = makeHabit({ schedule: { type: 'daily' } });
    expect(isHabitScheduledOnDate(habit, '2026-12-07')).toBe(true); // Mon
    expect(isHabitScheduledOnDate(habit, '2026-12-13')).toBe(true); // Sun
  });

  it('handles specific weekday schedules (Mon/Wed/Fri)', () => {
    const habit = makeHabit({ schedule: { type: 'weekdays', days: [1, 3, 5] } });
    expect(isHabitScheduledOnDate(habit, '2026-12-07')).toBe(true); // Mon
    expect(isHabitScheduledOnDate(habit, '2026-12-08')).toBe(false); // Tue
    expect(isHabitScheduledOnDate(habit, '2026-12-09')).toBe(true); // Wed
    expect(isHabitScheduledOnDate(habit, '2026-12-13')).toBe(false); // Sun
  });

  it('tracks measurable numeric completion and partial ratios', () => {
    const habit = makeHabit({ trackingType: 'numeric', targetValue: 2000, unit: 'ml' });
    const partial = makeLog('h1', '2026-12-10', 1000, false);
    const full = makeLog('h1', '2026-12-11', 2200, true);

    expect(isLogCompleted(habit, partial)).toBe(false);
    expect(getLogCompletionRatio(habit, partial)).toBe(0.5);
    expect(isLogCompleted(habit, full)).toBe(true);
    expect(getLogCompletionRatio(habit, full)).toBe(1);
  });

  it('calculates flexible weekly quota progress', () => {
    const habit = makeHabit({ schedule: { type: 'weekly_quota', timesPerWeek: 3 } });
    const weekDates = getWeekDates('2026-12-10'); // Dec 7..Dec 13
    const logs = new Map<string, HabitLog>([
      ['2026-12-07', makeLog('h1', '2026-12-07', 1)],
      ['2026-12-09', makeLog('h1', '2026-12-09', 1)],
    ]);

    const p1 = getWeeklyQuotaProgress(habit, logs, weekDates);
    expect(p1.completedCount).toBe(2);
    expect(p1.targetCount).toBe(3);
    expect(p1.isQuotaMet).toBe(false);

    logs.set('2026-12-12', makeLog('h1', '2026-12-12', 1));
    const p2 = getWeeklyQuotaProgress(habit, logs, weekDates);
    expect(p2.completedCount).toBe(3);
    expect(p2.isQuotaMet).toBe(true);
    expect(p2.ratio).toBe(1);
  });
});
