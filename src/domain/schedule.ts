import { Habit, HabitLog } from '../types/habit';
import { getIsoWeekday } from './dates';

/**
 * Checks whether a habit log counts as fully completed for the habit.
 */
export function isLogCompleted(habit: Habit, log?: HabitLog | null): boolean {
  if (!log || log.deletedAt) return false;
  if (habit.trackingType === 'boolean') {
    return log.completed || log.value >= 1;
  }
  return habit.targetValue > 0 && log.value >= habit.targetValue;
}

/**
 * Returns 0..1 completion ratio for a given day's log.
 */
export function getLogCompletionRatio(habit: Habit, log?: HabitLog | null): number {
  if (!log || log.deletedAt) return 0;
  if (habit.trackingType === 'boolean') {
    return log.completed || log.value >= 1 ? 1 : 0;
  }
  if (habit.targetValue <= 0) return 0;
  return Math.max(0, Math.min(1, log.value / habit.targetValue));
}

/**
 * Determines whether a habit is scheduled on a specific calendar date.
 * - daily: always true
 * - weekdays: true if the ISO weekday (1=Mon..7=Sun) is in schedule.days
 * - weekly_quota: flexible, true on any day of the week
 */
export function isHabitScheduledOnDate(habit: Habit, dateStr: string): boolean {
  if (habit.schedule.type === 'daily') return true;
  if (habit.schedule.type === 'weekdays') {
    const isoDay = getIsoWeekday(dateStr);
    return habit.schedule.days.includes(isoDay);
  }
  return true;
}

/**
 * Returns how many completions a habit targets in a full 7-day week.
 */
export function getWeeklyTargetCount(habit: Habit): number {
  if (habit.schedule.type === 'daily') return 7;
  if (habit.schedule.type === 'weekdays') return Math.max(1, habit.schedule.days.length);
  return Math.max(1, Math.min(7, habit.schedule.timesPerWeek));
}

export interface WeeklyQuotaStatus {
  completedCount: number;
  targetCount: number;
  isQuotaMet: boolean;
  ratio: number;
}

export function getWeeklyQuotaProgress(
  habit: Habit,
  habitLogs: Map<string, HabitLog> | undefined,
  weekDates: string[]
): WeeklyQuotaStatus {
  let completedCount = 0;
  for (const d of weekDates) {
    const log = habitLogs?.get(d);
    if (isLogCompleted(habit, log)) {
      completedCount++;
    }
  }
  const targetCount = getWeeklyTargetCount(habit);
  return {
    completedCount,
    targetCount,
    isQuotaMet: completedCount >= targetCount,
    ratio: targetCount > 0 ? Math.min(1, completedCount / targetCount) : 0,
  };
}
