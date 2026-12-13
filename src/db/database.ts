import Dexie, { type Table } from 'dexie';
import { Category, Habit, HabitLog, ScheduleConfig, TrackingType } from '../types/habit';

export interface MetaRecord {
  key: string;
  value: string;
}

class CadenceDatabase extends Dexie {
  categories!: Table<Category, string>;
  habits!: Table<Habit, string>;
  logs!: Table<HabitLog, string>;
  meta!: Table<MetaRecord, string>;

  constructor() {
    super('CadenceHabitTrackerDB');
    this.version(1).stores({
      categories: 'id, sortOrder, updatedAt',
      habits: 'id, categoryId, archived, updatedAt',
      logs: 'id, habitId, date, [habitId+date], updatedAt',
      meta: 'key',
    });
  }
}

export const db = new CadenceDatabase();

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function makeLogId(habitId: string, date: string): string {
  return `${habitId}_${date}`;
}

export async function toggleBooleanHabitLog(habit: Habit, date: string): Promise<void> {
  const id = makeLogId(habit.id, date);
  const existing = await db.logs.get(id);
  const now = new Date().toISOString();
  const nextCompleted = !(existing && !existing.deletedAt && existing.completed);

  await db.logs.put({
    id,
    habitId: habit.id,
    date,
    value: nextCompleted ? 1 : 0,
    completed: nextCompleted,
    updatedAt: now,
    deletedAt: null,
  });
}

export async function setNumericHabitLog(
  habit: Habit,
  date: string,
  value: number
): Promise<void> {
  const id = makeLogId(habit.id, date);
  const cleanValue = Math.max(0, Math.round(value * 100) / 100);
  const now = new Date().toISOString();

  await db.logs.put({
    id,
    habitId: habit.id,
    date,
    value: cleanValue,
    completed: habit.targetValue > 0 && cleanValue >= habit.targetValue,
    updatedAt: now,
    deletedAt: null,
  });
}

export interface HabitInput {
  id?: string;
  title: string;
  description: string;
  categoryId: string;
  trackingType: TrackingType;
  targetValue: number;
  unit?: string;
  schedule: ScheduleConfig;
  goalStatement: string;
  goalTargetPercent: number;
}

export async function saveHabit(input: HabitInput): Promise<Habit> {
  const now = new Date().toISOString();
  if (input.id) {
    const existing = await db.habits.get(input.id);
    if (existing) {
      const updated: Habit = {
        ...existing,
        title: input.title.trim(),
        description: input.description.trim(),
        categoryId: input.categoryId,
        trackingType: input.trackingType,
        targetValue: input.trackingType === 'boolean' ? 1 : Math.max(1, input.targetValue),
        unit: input.trackingType === 'numeric' ? (input.unit?.trim() || '') : undefined,
        schedule: input.schedule,
        goalStatement: input.goalStatement.trim(),
        goalTargetPercent: Math.max(10, Math.min(100, Math.round(input.goalTargetPercent))),
        isDemo: false,
        updatedAt: now,
        deletedAt: null,
      };
      await db.habits.put(updated);
      return updated;
    }
  }

  const created: Habit = {
    id: createId('hab'),
    title: input.title.trim(),
    description: input.description.trim(),
    categoryId: input.categoryId,
    trackingType: input.trackingType,
    targetValue: input.trackingType === 'boolean' ? 1 : Math.max(1, input.targetValue),
    unit: input.trackingType === 'numeric' ? (input.unit?.trim() || '') : undefined,
    schedule: input.schedule,
    goalStatement: input.goalStatement.trim(),
    goalTargetPercent: Math.max(10, Math.min(100, Math.round(input.goalTargetPercent))),
    archived: false,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  await db.habits.put(created);
  return created;
}

export async function setHabitArchived(habitId: string, archived: boolean): Promise<void> {
  const existing = await db.habits.get(habitId);
  if (!existing) return;
  await db.habits.put({
    ...existing,
    archived,
    updatedAt: new Date().toISOString(),
  });
}

export async function softDeleteHabit(habitId: string): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', db.habits, db.logs, async () => {
    const existing = await db.habits.get(habitId);
    if (existing) {
      await db.habits.put({ ...existing, deletedAt: now, updatedAt: now });
    }
    const relatedLogs = await db.logs.where('habitId').equals(habitId).toArray();
    for (const l of relatedLogs) {
      await db.logs.put({ ...l, deletedAt: now, updatedAt: now });
    }
  });
}

export async function saveCategory(
  input: Pick<Category, 'name' | 'color' | 'icon'> & { id?: string; nameDe?: string }
): Promise<Category> {
  const now = new Date().toISOString();
  if (input.id) {
    const existing = await db.categories.get(input.id);
    if (existing) {
      const updated: Category = {
        ...existing,
        name: input.name.trim(),
        nameDe: input.nameDe?.trim() || existing.nameDe,
        color: input.color,
        icon: input.icon,
        updatedAt: now,
        deletedAt: null,
      };
      await db.categories.put(updated);
      return updated;
    }
  }

  const count = await db.categories.count();
  const created: Category = {
    id: createId('cat'),
    name: input.name.trim(),
    nameDe: input.nameDe?.trim() || undefined,
    color: input.color,
    icon: input.icon,
    isDefault: false,
    sortOrder: count + 1,
    updatedAt: now,
    deletedAt: null,
  };
  await db.categories.put(created);
  return created;
}

export async function softDeleteCategory(categoryId: string, fallbackCategoryId: string): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', db.categories, db.habits, async () => {
    const cat = await db.categories.get(categoryId);
    if (!cat || cat.isDefault) return;
    await db.categories.put({ ...cat, deletedAt: now, updatedAt: now });

    const habits = await db.habits.where('categoryId').equals(categoryId).toArray();
    for (const h of habits) {
      await db.habits.put({ ...h, categoryId: fallbackCategoryId, updatedAt: now });
    }
  });
}
