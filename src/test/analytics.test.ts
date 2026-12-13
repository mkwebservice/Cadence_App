import { describe, expect, it } from 'vitest';
import {
  buildLogLookup,
  calculateHabitStreaks,
  getDailySummary,
  getMonthlySummary,
  getWeeklySummary,
} from '../domain/analytics';
import { getWeekDates } from '../domain/dates';
import { Category, Habit, HabitLog } from '../types/habit';

const categories: Category[] = [
  {
    id: 'cat_health',
    name: 'Health',
    color: '#10B981',
    icon: 'heart',
    isDefault: true,
    sortOrder: 1,
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'cat_business',
    name: 'Business',
    color: '#3B82F6',
    icon: 'briefcase',
    isDefault: true,
    sortOrder: 2,
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

function habit(overrides: Partial<Habit>): Habit {
  return {
    id: 'h1',
    title: 'Habit',
    description: '',
    categoryId: 'cat_health',
    trackingType: 'boolean',
    targetValue: 1,
    schedule: { type: 'daily' },
    goalStatement: 'Goal',
    goalTargetPercent: 80,
    archived: false,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    deletedAt: null,
    ...overrides,
  };
}

function log(habitId: string, date: string, value = 1, completed = true): HabitLog {
  return {
    id: `${habitId}_${date}`,
    habitId,
    date,
    value,
    completed,
    updatedAt: '2026-12-01T00:00:00Z',
    deletedAt: null,
  };
}

describe('analytics & streaks', () => {
  it('preserves weekday streaks across unscheduled rest days and incomplete today', () => {
    // Mon-Fri habit: Fri Dec 4, Mon Dec 7, Tue Dec 8, Wed Dec 9 completed.
    // On Thu Dec 10 (not yet completed), active streak should still be 4!
    const h = habit({ id: 'dw', schedule: { type: 'weekdays', days: [1, 2, 3, 4, 5] } });
    const lookup = buildLogLookup([
      log('dw', '2026-12-04'),
      log('dw', '2026-12-07'),
      log('dw', '2026-12-08'),
      log('dw', '2026-12-09'),
    ]);

    const streaks = calculateHabitStreaks(h, lookup.get('dw'), '2026-12-10');
    expect(streaks.currentStreak).toBe(4);
    expect(streaks.bestStreak).toBe(4);
    expect(streaks.unit).toBe('days');
  });

  it('computes weekly quota streaks in weeks', () => {
    const h = habit({ id: 'wq', schedule: { type: 'weekly_quota', timesPerWeek: 2 } });
    const lookup = buildLogLookup([
      // Week of Nov 30..Dec 6 (2 completions -> met)
      log('wq', '2026-12-01'),
      log('wq', '2026-12-03'),
      // Week of Dec 7..Dec 13 (2 completions -> met)
      log('wq', '2026-12-08'),
      log('wq', '2026-12-10'),
    ]);

    const streaks = calculateHabitStreaks(h, lookup.get('wq'), '2026-12-13');
    expect(streaks.currentStreak).toBe(2);
    expect(streaks.bestStreak).toBe(2);
    expect(streaks.unit).toBe('weeks');
  });

  it('computes daily, weekly, and monthly summaries with goal status', () => {
    const h1 = habit({ id: 'h1', categoryId: 'cat_health', goalTargetPercent: 75 });
    const h2 = habit({
      id: 'h2',
      categoryId: 'cat_business',
      trackingType: 'numeric',
      targetValue: 60,
      unit: 'min',
      goalTargetPercent: 80,
    });

    const logs: HabitLog[] = [
      log('h1', '2026-12-01', 1, true),
      log('h1', '2026-12-02', 1, true),
      log('h1', '2026-12-03', 1, true),
      log('h2', '2026-12-01', 60, true),
      log('h2', '2026-12-02', 30, false), // 50% partial
    ];
    const lookup = buildLogLookup(logs);

    // Daily summary for Dec 2: h1 = 100%, h2 = 50% -> average 75%, completedCount = 1/2
    const daily = getDailySummary([h1, h2], lookup, '2026-12-02');
    expect(daily.scheduledCount).toBe(2);
    expect(daily.completedCount).toBe(1);
    expect(daily.completionPercent).toBe(75);

    // Weekly summary for week containing Dec 2 (Nov 30..Dec 6)
    const weekly = getWeeklySummary([h1, h2], lookup, categories, getWeekDates('2026-12-02'));
    expect(weekly.totalTarget).toBe(14);
    expect(weekly.totalCompleted).toBe(4);
    expect(weekly.categoryProgress.find((c) => c.categoryId === 'cat_health')?.completedUnits).toBe(3);

    // Monthly summary up to Dec 3 (3 elapsed days)
    const monthly = getMonthlySummary([h1, h2], lookup, categories, 2026, 11, '2026-12-03');
    const h1Stat = monthly.habitStats.find((s) => s.habit.id === 'h1')!;
    const h2Stat = monthly.habitStats.find((s) => s.habit.id === 'h2')!;
    expect(h1Stat.actualPercent).toBe(100);
    expect(h1Stat.status).toBe('reached');
    expect(h2Stat.actualPercent).toBe(33);
    expect(h2Stat.status).toBe('needs_attention');
  });
});
