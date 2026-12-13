import { addDays, getTodayKey } from '../domain/dates';
import { isHabitScheduledOnDate } from '../domain/schedule';
import { Category, Habit, HabitLog } from '../types/habit';
import { db, makeLogId } from './database';

export const DEFAULT_CATEGORY_IDS = {
  HEALTH: 'cat_health',
  BUSINESS: 'cat_business',
  PERSONAL_DEV: 'cat_personal_dev',
} as const;

export function buildDefaultCategories(timestamp: string): Category[] {
  return [
    {
      id: DEFAULT_CATEGORY_IDS.HEALTH,
      name: 'Health',
      nameDe: 'Gesundheit',
      color: '#10B981',
      icon: 'heart',
      isDefault: true,
      sortOrder: 1,
      updatedAt: timestamp,
      deletedAt: null,
    },
    {
      id: DEFAULT_CATEGORY_IDS.BUSINESS,
      name: 'Business',
      nameDe: 'Business',
      color: '#3B82F6',
      icon: 'briefcase',
      isDefault: true,
      sortOrder: 2,
      updatedAt: timestamp,
      deletedAt: null,
    },
    {
      id: DEFAULT_CATEGORY_IDS.PERSONAL_DEV,
      name: 'Personal Development',
      nameDe: 'Persönliche Entwicklung',
      color: '#8B5CF6',
      icon: 'book',
      isDefault: true,
      sortOrder: 3,
      updatedAt: timestamp,
      deletedAt: null,
    },
  ];
}

function buildDemoHabits(timestamp: string): Habit[] {
  return [
    {
      id: 'demo_hab_mobility',
      title: 'Morning Mobility & Walk',
      description: '15 minutes of light stretching and outdoor daylight walk before coffee.',
      categoryId: DEFAULT_CATEGORY_IDS.HEALTH,
      trackingType: 'boolean',
      targetValue: 1,
      schedule: { type: 'daily' },
      goalStatement: 'Start every morning energized and pain-free',
      goalTargetPercent: 85,
      archived: false,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    },
    {
      id: 'demo_hab_water',
      title: 'Hydration Target',
      description: 'Track daily water intake steadily across morning and afternoon.',
      categoryId: DEFAULT_CATEGORY_IDS.HEALTH,
      trackingType: 'numeric',
      targetValue: 2000,
      unit: 'ml',
      schedule: { type: 'daily' },
      goalStatement: 'Maintain 2L daily hydration for focus & recovery',
      goalTargetPercent: 80,
      archived: false,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    },
    {
      id: 'demo_hab_deepwork',
      title: 'Deep Work Block',
      description: 'Uninterrupted, notification-free work on the #1 business priority.',
      categoryId: DEFAULT_CATEGORY_IDS.BUSINESS,
      trackingType: 'numeric',
      targetValue: 90,
      unit: 'min',
      schedule: { type: 'weekdays', days: [1, 2, 3, 4, 5] },
      goalStatement: 'Deliver 7.5 hours of high-leverage deep work every week',
      goalTargetPercent: 80,
      archived: false,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    },
    {
      id: 'demo_hab_outreach',
      title: 'Strategic Review & Outreach',
      description: 'Review key metrics, follow up with 2 contacts, and refine weekly priorities.',
      categoryId: DEFAULT_CATEGORY_IDS.BUSINESS,
      trackingType: 'boolean',
      targetValue: 1,
      schedule: { type: 'weekly_quota', timesPerWeek: 3 },
      goalStatement: 'Keep momentum on long-term partnerships and pipeline',
      goalTargetPercent: 75,
      archived: false,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    },
    {
      id: 'demo_hab_reading',
      title: 'Focused Reading',
      description: 'Read non-fiction or skill-building books without phone distractions.',
      categoryId: DEFAULT_CATEGORY_IDS.PERSONAL_DEV,
      trackingType: 'numeric',
      targetValue: 20,
      unit: 'pages',
      schedule: { type: 'daily' },
      goalStatement: 'Finish 12 high-impact books this year',
      goalTargetPercent: 75,
      archived: false,
      isDemo: true,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null,
    },
  ];
}

function buildDemoLogs(habits: Habit[], timestamp: string): HabitLog[] {
  const today = getTodayKey();
  const logs: HabitLog[] = [];

  // Deterministic realistic pattern over the past 21 days (excluding today for some so Today feels actionable!)
  const patterns: Record<string, number[]> = {
    demo_hab_mobility: [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1],
    demo_hab_water: [
      2000, 1750, 2000, 2000, 1500, 2000, 2000, 2000, 1250, 2000, 2000, 2000, 1750,
      2000, 2000, 2000, 2000, 1500, 2000, 2000, 2000, 1250,
    ],
    demo_hab_deepwork: [
      90, 90, 60, 90, 90, 0, 0, 90, 90, 90, 45, 90, 0, 0, 90, 90, 90, 90, 90, 0, 0, 60,
    ],
    demo_hab_outreach: [1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0],
    demo_hab_reading: [
      20, 25, 10, 20, 20, 20, 0, 20, 20, 15, 20, 20, 20, 20, 0, 20, 20, 20, 25, 20, 20, 0,
    ],
  };

  for (const habit of habits) {
    const series = patterns[habit.id] || [];
    for (let offset = 21; offset >= 0; offset--) {
      const dateStr = addDays(today, -offset);
      const idx = 21 - offset;
      const val = series[idx] ?? 0;

      // Respect weekday schedule for non-today demo logs
      if (habit.schedule.type === 'weekdays' && !isHabitScheduledOnDate(habit, dateStr)) {
        continue;
      }

      if (val > 0) {
        logs.push({
          id: makeLogId(habit.id, dateStr),
          habitId: habit.id,
          date: dateStr,
          value: val,
          completed: val >= habit.targetValue,
          updatedAt: timestamp,
          deletedAt: null,
        });
      }
    }
  }

  return logs;
}

/**
 * Initializes the database on first launch with the 3 core categories
 * and realistic starter demo habits + 21 days of sample history.
 */
export async function initializeDatabase(): Promise<void> {
  const initialized = await db.meta.get('initialized_v1');
  if (initialized) {
    // Ensure default categories exist even if cleared
    const catCount = await db.categories.count();
    if (catCount === 0) {
      await db.categories.bulkPut(buildDefaultCategories(new Date().toISOString()));
    }
    return;
  }

  const now = new Date().toISOString();
  const categories = buildDefaultCategories(now);
  const demoHabits = buildDemoHabits(now);
  const demoLogs = buildDemoLogs(demoHabits, now);

  await db.transaction('rw', db.categories, db.habits, db.logs, db.meta, async () => {
    await db.categories.bulkPut(categories);
    await db.habits.bulkPut(demoHabits);
    await db.logs.bulkPut(demoLogs);
    await db.meta.put({ key: 'initialized_v1', value: 'true' });
    await db.meta.put({ key: 'demo_banner_dismissed', value: 'false' });
  });
}

/**
 * 1-click removal of all demo habits and their logs, keeping categories and any user-created habits.
 */
export async function clearDemoData(): Promise<void> {
  await db.transaction('rw', db.habits, db.logs, db.meta, async () => {
    const allHabits = await db.habits.toArray();
    const demoIds = allHabits.filter((h) => h.isDemo || h.id.startsWith('demo_')).map((h) => h.id);
    if (demoIds.length > 0) {
      await db.habits.bulkDelete(demoIds);
      for (const id of demoIds) {
        await db.logs.where('habitId').equals(id).delete();
      }
    }
    await db.meta.put({ key: 'demo_banner_dismissed', value: 'true' });
  });
}

/**
 * Loads demo habits & sample history (useful if the user wants to re-explore with sample data).
 */
export async function loadDemoData(): Promise<void> {
  const now = new Date().toISOString();
  const defaultCats = buildDefaultCategories(now);
  const demoHabits = buildDemoHabits(now);
  const demoLogs = buildDemoLogs(demoHabits, now);

  await db.transaction('rw', db.categories, db.habits, db.logs, db.meta, async () => {
    for (const c of defaultCats) {
      const existing = await db.categories.get(c.id);
      if (!existing) {
        await db.categories.put(c);
      }
    }
    await db.habits.bulkPut(demoHabits);
    await db.logs.bulkPut(demoLogs);
    await db.meta.put({ key: 'demo_banner_dismissed', value: 'false' });
  });
}
