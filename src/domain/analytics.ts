import { Category, Habit, HabitLog } from '../types/habit';
import {
  addDays,
  compareDateKeys,
  getMonthDates,
  getWeekDates,
  getWeekStart,
} from './dates';
import {
  getLogCompletionRatio,
  getWeeklyQuotaProgress,
  getWeeklyTargetCount,
  isHabitScheduledOnDate,
  isLogCompleted,
} from './schedule';

export type LogLookup = Map<string, Map<string, HabitLog>>;

export function buildLogLookup(logs: HabitLog[]): LogLookup {
  const map: LogLookup = new Map();
  for (const log of logs) {
    if (log.deletedAt) continue;
    let perHabit = map.get(log.habitId);
    if (!perHabit) {
      perHabit = new Map();
      map.set(log.habitId, perHabit);
    }
    perHabit.set(log.date, log);
  }
  return map;
}

export interface StreakInfo {
  currentStreak: number;
  bestStreak: number;
  unit: 'days' | 'weeks';
}

/**
 * Calculates current and best streaks for a habit up to referenceDate (typically today).
 * - Daily / Weekdays: unscheduled rest days do not break streaks; if referenceDate is scheduled
 *   but not completed yet, active streak continues from the previous scheduled day.
 * - Weekly Quota: counts consecutive ISO weeks meeting timesPerWeek.
 */
export function calculateHabitStreaks(
  habit: Habit,
  habitLogs: Map<string, HabitLog> | undefined,
  referenceDate: string
): StreakInfo {
  if (!habitLogs || habitLogs.size === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      unit: habit.schedule.type === 'weekly_quota' ? 'weeks' : 'days',
    };
  }

  const completedDates = Array.from(habitLogs.values())
    .filter((l) => !l.deletedAt && isLogCompleted(habit, l) && compareDateKeys(l.date, referenceDate) <= 0)
    .map((l) => l.date)
    .sort(compareDateKeys);

  if (completedDates.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      unit: habit.schedule.type === 'weekly_quota' ? 'weeks' : 'days',
    };
  }

  if (habit.schedule.type === 'weekly_quota') {
    const earliestWeek = getWeekStart(completedDates[0]);
    const currentWeek = getWeekStart(referenceDate);

    // Build list of week starts from earliestWeek to currentWeek
    const weeks: string[] = [];
    let cursor = earliestWeek;
    let safety = 0;
    while (compareDateKeys(cursor, currentWeek) <= 0 && safety < 260) {
      weeks.push(cursor);
      cursor = addDays(cursor, 7);
      safety++;
    }

    const metFlags = weeks.map((wStart) => {
      const wDates = getWeekDates(wStart);
      return getWeeklyQuotaProgress(habit, habitLogs, wDates).isQuotaMet;
    });

    let bestStreak = 0;
    let run = 0;
    for (const met of metFlags) {
      if (met) {
        run++;
        if (run > bestStreak) bestStreak = run;
      } else {
        run = 0;
      }
    }

    // Current streak: if current week is not met yet, check ending at previous week
    let idx = metFlags.length - 1;
    if (idx >= 0 && !metFlags[idx]) {
      idx--;
    }
    let currentStreak = 0;
    while (idx >= 0 && metFlags[idx]) {
      currentStreak++;
      idx--;
    }

    return { currentStreak, bestStreak, unit: 'weeks' };
  }

  // Daily or Weekdays
  const completedSet = new Set(completedDates);
  const earliest = completedDates[0];

  // Best streak scan from earliest completed date to referenceDate
  let bestStreak = 0;
  let running = 0;
  let cursor = earliest;
  let safety = 0;
  while (compareDateKeys(cursor, referenceDate) <= 0 && safety < 1500) {
    const scheduled = isHabitScheduledOnDate(habit, cursor);
    const done = completedSet.has(cursor);
    if (done) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else if (scheduled) {
      running = 0;
    }
    cursor = addDays(cursor, 1);
    safety++;
  }

  // Current streak backwards from referenceDate
  let currentStreak = 0;
  let backCursor = referenceDate;
  if (isHabitScheduledOnDate(habit, backCursor) && !completedSet.has(backCursor)) {
    backCursor = addDays(backCursor, -1);
  }
  let backSafety = 0;
  while (compareDateKeys(backCursor, earliest) >= 0 && backSafety < 1500) {
    const scheduled = isHabitScheduledOnDate(habit, backCursor);
    const done = completedSet.has(backCursor);
    if (done) {
      currentStreak++;
    } else if (scheduled) {
      break;
    }
    backCursor = addDays(backCursor, -1);
    backSafety++;
  }

  return { currentStreak, bestStreak, unit: 'days' };
}

export interface DailySummary {
  date: string;
  scheduledCount: number;
  completedCount: number;
  completionPercent: number;
}

export function getDailySummary(
  habits: Habit[],
  logLookup: LogLookup,
  dateStr: string
): DailySummary {
  const active = habits.filter((h) => !h.archived && !h.deletedAt);
  const weekDates = getWeekDates(dateStr);

  let scheduledCount = 0;
  let completedCount = 0;
  let ratioSum = 0;

  for (const habit of active) {
    const habitLogs = logLookup.get(habit.id);
    const log = habitLogs?.get(dateStr);
    const doneToday = isLogCompleted(habit, log);
    const ratioToday = getLogCompletionRatio(habit, log);

    if (habit.schedule.type === 'weekly_quota') {
      const q = getWeeklyQuotaProgress(habit, habitLogs, weekDates);
      // Include in today's progress if quota not yet met OR user logged today
      if (!q.isQuotaMet || doneToday || ratioToday > 0) {
        scheduledCount++;
        if (doneToday) completedCount++;
        ratioSum += ratioToday;
      }
    } else if (isHabitScheduledOnDate(habit, dateStr)) {
      scheduledCount++;
      if (doneToday) completedCount++;
      ratioSum += ratioToday;
    }
  }

  const completionPercent =
    scheduledCount > 0 ? Math.round((ratioSum / scheduledCount) * 100) : 0;

  return {
    date: dateStr,
    scheduledCount,
    completedCount,
    completionPercent,
  };
}

export interface CategoryProgress {
  categoryId: string;
  habitCount: number;
  completedUnits: number;
  targetUnits: number;
  percent: number;
}

export interface WeeklyHabitRow {
  habit: Habit;
  completedCount: number;
  targetCount: number;
  percent: number;
  isQuotaMet: boolean;
}

export interface WeeklySummary {
  weekDates: string[];
  overallPercent: number;
  totalCompleted: number;
  totalTarget: number;
  habitRows: WeeklyHabitRow[];
  categoryProgress: CategoryProgress[];
}

export function getWeeklySummary(
  habits: Habit[],
  logLookup: LogLookup,
  categories: Category[],
  weekDates: string[]
): WeeklySummary {
  const active = habits.filter((h) => !h.archived && !h.deletedAt);
  const habitRows: WeeklyHabitRow[] = [];

  let totalCompleted = 0;
  let totalTarget = 0;

  const catAgg = new Map<string, { habitCount: number; completed: number; target: number }>();
  for (const cat of categories) {
    if (!cat.deletedAt) {
      catAgg.set(cat.id, { habitCount: 0, completed: 0, target: 0 });
    }
  }

  for (const habit of active) {
    const habitLogs = logLookup.get(habit.id);
    const quota = getWeeklyQuotaProgress(habit, habitLogs, weekDates);
    const cappedCompleted = Math.min(quota.completedCount, quota.targetCount);

    habitRows.push({
      habit,
      completedCount: quota.completedCount,
      targetCount: quota.targetCount,
      percent: Math.round(quota.ratio * 100),
      isQuotaMet: quota.isQuotaMet,
    });

    totalCompleted += cappedCompleted;
    totalTarget += quota.targetCount;

    const bucket = catAgg.get(habit.categoryId);
    if (bucket) {
      bucket.habitCount += 1;
      bucket.completed += cappedCompleted;
      bucket.target += quota.targetCount;
    }
  }

  const categoryProgress: CategoryProgress[] = categories
    .filter((c) => !c.deletedAt)
    .map((c) => {
      const b = catAgg.get(c.id) || { habitCount: 0, completed: 0, target: 0 };
      return {
        categoryId: c.id,
        habitCount: b.habitCount,
        completedUnits: b.completed,
        targetUnits: b.target,
        percent: b.target > 0 ? Math.round((b.completed / b.target) * 100) : 0,
      };
    });

  const overallPercent =
    totalTarget > 0 ? Math.round((totalCompleted / totalTarget) * 100) : 0;

  return {
    weekDates,
    overallPercent,
    totalCompleted,
    totalTarget,
    habitRows,
    categoryProgress,
  };
}

export interface MonthlyDayStat {
  date: string;
  completedCount: number;
  scheduledCount: number;
  intensity: number; // 0..1
  isFuture: boolean;
}

export type GoalStatus = 'reached' | 'on_track' | 'needs_attention' | 'upcoming';

export interface MonthlyHabitStat {
  habit: Habit;
  completedCount: number;
  expectedCount: number;
  actualPercent: number;
  goalTargetPercent: number;
  status: GoalStatus;
  streaks: StreakInfo;
}

export interface MonthlySummary {
  year: number;
  monthIndex0: number;
  overallPercent: number;
  totalCheckIns: number;
  dayStats: Map<string, MonthlyDayStat>;
  habitStats: MonthlyHabitStat[];
  categoryProgress: CategoryProgress[];
}

export function getMonthlySummary(
  habits: Habit[],
  logLookup: LogLookup,
  categories: Category[],
  year: number,
  monthIndex0: number,
  todayStr: string
): MonthlySummary {
  const active = habits.filter((h) => !h.archived && !h.deletedAt);
  const monthDates = getMonthDates(year, monthIndex0);
  const lastMonthDate = monthDates[monthDates.length - 1];
  const firstMonthDate = monthDates[0];

  const dayStats = new Map<string, MonthlyDayStat>();
  let totalCheckIns = 0;

  for (const dateStr of monthDates) {
    const isFuture = compareDateKeys(dateStr, todayStr) > 0;
    let scheduledCount = 0;
    let completedCount = 0;
    let ratioSum = 0;

    for (const habit of active) {
      const log = logLookup.get(habit.id)?.get(dateStr);
      const done = isLogCompleted(habit, log);
      const ratio = getLogCompletionRatio(habit, log);

      if (done) totalCheckIns++;

      if (habit.schedule.type === 'weekly_quota') {
        if (done || ratio > 0) {
          scheduledCount++;
          if (done) completedCount++;
          ratioSum += ratio;
        }
      } else if (isHabitScheduledOnDate(habit, dateStr)) {
        scheduledCount++;
        if (done) completedCount++;
        ratioSum += ratio;
      }
    }

    dayStats.set(dateStr, {
      date: dateStr,
      completedCount,
      scheduledCount,
      intensity: scheduledCount > 0 ? Math.min(1, ratioSum / scheduledCount) : 0,
      isFuture,
    });
  }

  // Elapsed dates in this month up to todayStr
  const elapsedDates = monthDates.filter((d) => compareDateKeys(d, todayStr) <= 0);
  const isEntirelyFuture = compareDateKeys(firstMonthDate, todayStr) > 0;
  const referenceForStreak =
    compareDateKeys(lastMonthDate, todayStr) < 0 ? lastMonthDate : todayStr;

  const catAgg = new Map<string, { habitCount: number; completed: number; target: number }>();
  for (const cat of categories) {
    if (!cat.deletedAt) {
      catAgg.set(cat.id, { habitCount: 0, completed: 0, target: 0 });
    }
  }

  let overallCompleted = 0;
  let overallExpected = 0;

  const habitStats: MonthlyHabitStat[] = active.map((habit) => {
    const habitLogs = logLookup.get(habit.id);
    let completedCount = 0;
    for (const d of monthDates) {
      if (isLogCompleted(habit, habitLogs?.get(d))) {
        completedCount++;
      }
    }

    let expectedCount = 0;
    if (!isEntirelyFuture) {
      if (habit.schedule.type === 'weekly_quota') {
        const weeksElapsed = Math.max(1, elapsedDates.length / 7);
        expectedCount = Math.max(
          1,
          Math.round(weeksElapsed * getWeeklyTargetCount(habit))
        );
      } else {
        for (const d of elapsedDates) {
          if (isHabitScheduledOnDate(habit, d)) {
            expectedCount++;
          }
        }
      }
    }

    const actualPercent =
      expectedCount > 0
        ? Math.min(100, Math.round((completedCount / expectedCount) * 100))
        : 0;

    let status: GoalStatus = 'upcoming';
    if (!isEntirelyFuture && expectedCount > 0) {
      if (actualPercent >= habit.goalTargetPercent) {
        status = 'reached';
      } else if (actualPercent >= habit.goalTargetPercent * 0.75) {
        status = 'on_track';
      } else {
        status = 'needs_attention';
      }
    }

    const capped = Math.min(completedCount, expectedCount);
    overallCompleted += capped;
    overallExpected += expectedCount;

    const bucket = catAgg.get(habit.categoryId);
    if (bucket) {
      bucket.habitCount += 1;
      bucket.completed += capped;
      bucket.target += expectedCount;
    }

    return {
      habit,
      completedCount,
      expectedCount,
      actualPercent,
      goalTargetPercent: habit.goalTargetPercent,
      status,
      streaks: calculateHabitStreaks(habit, habitLogs, referenceForStreak),
    };
  });

  const categoryProgress: CategoryProgress[] = categories
    .filter((c) => !c.deletedAt)
    .map((c) => {
      const b = catAgg.get(c.id) || { habitCount: 0, completed: 0, target: 0 };
      return {
        categoryId: c.id,
        habitCount: b.habitCount,
        completedUnits: b.completed,
        targetUnits: b.target,
        percent: b.target > 0 ? Math.round((b.completed / b.target) * 100) : 0,
      };
    });

  const overallPercent =
    overallExpected > 0 ? Math.round((overallCompleted / overallExpected) * 100) : 0;

  return {
    year,
    monthIndex0,
    overallPercent,
    totalCheckIns,
    dayStats,
    habitStats,
    categoryProgress,
  };
}
