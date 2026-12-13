import { BackupPayload, Category, Habit, HabitLog } from '../types/habit';
import { db } from './database';

export function serializeBackup(
  categories: Category[],
  habits: Habit[],
  logs: HabitLog[]
): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    categories: categories.filter((c) => !c.deletedAt),
    habits: habits.filter((h) => !h.deletedAt),
    logs: logs.filter((l) => !l.deletedAt),
  };
}

export function parseAndValidateBackup(rawJson: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup must be a JSON object.');
  }

  const obj = parsed as Partial<BackupPayload>;
  if (obj.version !== 1) {
    throw new Error('Unsupported backup version.');
  }
  if (!Array.isArray(obj.categories) || !Array.isArray(obj.habits) || !Array.isArray(obj.logs)) {
    throw new Error('Backup is missing required collections (categories, habits, logs).');
  }

  for (const c of obj.categories) {
    if (!c.id || !c.name || !c.color) {
      throw new Error('Invalid category entry in backup.');
    }
  }
  for (const h of obj.habits) {
    if (!h.id || !h.title || !h.categoryId || !h.schedule) {
      throw new Error('Invalid habit entry in backup.');
    }
  }
  for (const l of obj.logs) {
    if (!l.id || !l.habitId || !l.date || typeof l.value !== 'number') {
      throw new Error('Invalid log entry in backup.');
    }
  }

  return {
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    categories: obj.categories,
    habits: obj.habits,
    logs: obj.logs,
  };
}

export async function exportDatabaseToJson(): Promise<string> {
  const [categories, habits, logs] = await Promise.all([
    db.categories.toArray(),
    db.habits.toArray(),
    db.logs.toArray(),
  ]);
  return JSON.stringify(serializeBackup(categories, habits, logs), null, 2);
}

export async function importBackupToDatabase(
  rawJson: string,
  mode: 'merge' | 'replace' = 'merge'
): Promise<{ categories: number; habits: number; logs: number }> {
  const payload = parseAndValidateBackup(rawJson);

  await db.transaction('rw', db.categories, db.habits, db.logs, async () => {
    if (mode === 'replace') {
      await db.categories.clear();
      await db.habits.clear();
      await db.logs.clear();
    }
    if (payload.categories.length > 0) {
      await db.categories.bulkPut(payload.categories);
    }
    if (payload.habits.length > 0) {
      await db.habits.bulkPut(payload.habits);
    }
    if (payload.logs.length > 0) {
      await db.logs.bulkPut(payload.logs);
    }
  });

  return {
    categories: payload.categories.length,
    habits: payload.habits.length,
    logs: payload.logs.length,
  };
}
