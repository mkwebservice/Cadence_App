export type TrackingType = 'boolean' | 'numeric';

export type ScheduleConfig =
  | { type: 'daily' }
  | { type: 'weekdays'; days: number[] } // 1 = Mon ... 7 = Sun
  | { type: 'weekly_quota'; timesPerWeek: number }; // 1..7

export type CategoryIconKey =
  | 'heart'
  | 'briefcase'
  | 'book'
  | 'sparkles'
  | 'dumbbell'
  | 'brain'
  | 'target'
  | 'leaf'
  | 'flame'
  | 'sun';

export interface Category {
  id: string;
  name: string;
  nameDe?: string;
  color: string;
  icon: CategoryIconKey;
  isDefault: boolean;
  sortOrder: number;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface Habit {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  trackingType: TrackingType;
  targetValue: number; // 1 for boolean; > 0 for numeric
  unit?: string;
  schedule: ScheduleConfig;
  goalStatement: string;
  goalTargetPercent: number; // e.g., 80 (%)
  archived: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface HabitLog {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string; // YYYY-MM-DD (local)
  value: number;
  completed: boolean;
  updatedAt: string;
  deletedAt?: string | null;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type Language = 'en' | 'de';
export type NavView = 'today' | 'weekly' | 'monthly' | 'habits' | 'settings';

export type SyncStatus = 'local_only' | 'idle' | 'syncing' | 'synced' | 'error';

export interface SyncConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  lastSyncedAt?: string | null;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  categories: Category[];
  habits: Habit[];
  logs: HabitLog[];
}
