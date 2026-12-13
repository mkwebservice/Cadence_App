import { describe, expect, it } from 'vitest';
import { parseAndValidateBackup, serializeBackup } from '../db/backup';
import { Category, Habit, HabitLog } from '../types/habit';

describe('JSON backup serialization & validation', () => {
  it('round-trips valid backup payloads and strips soft-deleted items', () => {
    const cats: Category[] = [
      {
        id: 'cat_health',
        name: 'Health',
        color: '#10B981',
        icon: 'heart',
        isDefault: true,
        sortOrder: 1,
        updatedAt: '2026-12-01T00:00:00Z',
        deletedAt: null,
      },
      {
        id: 'cat_deleted',
        name: 'Old',
        color: '#000000',
        icon: 'leaf',
        isDefault: false,
        sortOrder: 2,
        updatedAt: '2026-12-01T00:00:00Z',
        deletedAt: '2026-12-02T00:00:00Z',
      },
    ];
    const habits: Habit[] = [
      {
        id: 'h1',
        title: 'Walk',
        description: 'Daily walk',
        categoryId: 'cat_health',
        trackingType: 'boolean',
        targetValue: 1,
        schedule: { type: 'daily' },
        goalStatement: 'Stay active',
        goalTargetPercent: 80,
        archived: false,
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
        deletedAt: null,
      },
    ];
    const logs: HabitLog[] = [
      {
        id: 'h1_2026-12-10',
        habitId: 'h1',
        date: '2026-12-10',
        value: 1,
        completed: true,
        updatedAt: '2026-12-10T09:00:00Z',
        deletedAt: null,
      },
    ];

    const payload = serializeBackup(cats, habits, logs);
    expect(payload.categories).toHaveLength(1);

    const parsed = parseAndValidateBackup(JSON.stringify(payload));
    expect(parsed.version).toBe(1);
    expect(parsed.habits[0].title).toBe('Walk');
    expect(parsed.logs[0].value).toBe(1);
  });

  it('rejects malformed or unsupported backup payloads', () => {
    expect(() => parseAndValidateBackup('not json')).toThrow();
    expect(() => parseAndValidateBackup(JSON.stringify({ version: 99 }))).toThrow();
    expect(() =>
      parseAndValidateBackup(JSON.stringify({ version: 1, categories: [], habits: 'bad', logs: [] }))
    ).toThrow();
  });
});
