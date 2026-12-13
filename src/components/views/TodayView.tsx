import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react';
import { Category, Habit } from '../../types/habit';
import { addDays, getTodayKey, getWeekDates } from '../../domain/dates';
import {
  calculateHabitStreaks,
  getDailySummary,
  LogLookup,
} from '../../domain/analytics';
import {
  getWeeklyQuotaProgress,
  isHabitScheduledOnDate,
} from '../../domain/schedule';
import { useI18n } from '../../i18n/I18nContext';
import { formatFullDate, getCategoryDisplayName } from '../../i18n/translations';
import { ProgressRing } from '../common/ProgressRing';
import { EmptyState } from '../common/EmptyState';
import { HabitCard } from '../habits/HabitCard';

interface TodayViewProps {
  habits: Habit[];
  categories: Category[];
  logLookup: LogLookup;
  onToggleBoolean: (habit: Habit, date: string) => void;
  onSetNumeric: (habit: Habit, date: string, value: number) => void;
  onEditHabit: (habit: Habit) => void;
  onCreateHabit: () => void;
}

export function TodayView({
  habits,
  categories,
  logLookup,
  onToggleBoolean,
  onSetNumeric,
  onEditHabit,
  onCreateHabit,
}: TodayViewProps) {
  const { t, lang } = useI18n();
  const todayKey = getTodayKey();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived && !h.deletedAt),
    [habits]
  );

  const filteredHabits = useMemo(() => {
    if (selectedCategoryId === 'all') return activeHabits;
    return activeHabits.filter((h) => h.categoryId === selectedCategoryId);
  }, [activeHabits, selectedCategoryId]);

  const dailySummary = useMemo(
    () => getDailySummary(filteredHabits, logLookup, selectedDate),
    [filteredHabits, logLookup, selectedDate]
  );

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  const { scheduledHabits, optionalHabits } = useMemo(() => {
    const scheduled: Habit[] = [];
    const optional: Habit[] = [];
    for (const h of filteredHabits) {
      if (isHabitScheduledOnDate(h, selectedDate)) {
        scheduled.push(h);
      } else {
        optional.push(h);
      }
    }
    return { scheduledHabits: scheduled, optionalHabits: optional };
  }, [filteredHabits, selectedDate]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t.today.greetingMorning;
    if (hour < 18) return t.today.greetingAfternoon;
    return t.today.greetingEvening;
  }, [t]);

  const isViewingToday = selectedDate === todayKey;

  return (
    <div className="space-y-6">
      {/* Hero Summary Card */}
      <section className="rounded-3xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-card dark:shadow-card-dark">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {greeting}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5 capitalize">
                {formatFullDate(selectedDate, lang)}
              </h1>
            </div>

            {/* Date Stepper */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle-light dark:bg-subtle-dark">
              <button
                type="button"
                onClick={() => setSelectedDate((d) => addDays(d, -1))}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayKey)}
                disabled={isViewingToday}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isViewingToday
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/70'
                }`}
              >
                {t.actions.todayJump}
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate((d) => addDays(d, 1))}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Daily Progress Ring */}
          <div className="flex items-center gap-4 self-start sm:self-center">
            <ProgressRing
              percent={dailySummary.completionPercent}
              size={84}
              strokeWidth={7}
              color="#10B981"
              label={
                <span className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {dailySummary.completionPercent}%
                </span>
              }
            />
            <div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.today.dailyProgress}
              </div>
              <div className="text-lg font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {dailySummary.completedCount} / {dailySummary.scheduledCount}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.today.completedOf}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        <button
          type="button"
          onClick={() => setSelectedCategoryId('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            selectedCategoryId === 'all'
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
          }`}
        >
          {t.today.allCategories} ({activeHabits.length})
        </button>

        {categories.map((cat) => {
          const count = activeHabits.filter((h) => h.categoryId === cat.id).length;
          const active = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
                active
                  ? 'border-transparent text-white shadow-sm'
                  : 'bg-surface-light dark:bg-surface-dark border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
              style={active ? { backgroundColor: cat.color } : undefined}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: active ? '#FFFFFF' : cat.color }}
              />
              <span>{getCategoryDisplayName(cat, lang)}</span>
              <span className={active ? 'opacity-80' : 'text-slate-400'}>({count})</span>
            </button>
          );
        })}
      </div>

      {/* Habit Lists */}
      {activeHabits.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title={t.today.emptyAllTitle}
          description={t.today.emptyAllDesc}
          action={
            <button
              type="button"
              onClick={onCreateHabit}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{t.actions.newHabit}</span>
            </button>
          }
        />
      ) : scheduledHabits.length === 0 && optionalHabits.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title={t.today.emptyScheduledTitle}
          description={t.today.emptyScheduledDesc}
        />
      ) : (
        <div className="space-y-6">
          {scheduledHabits.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
                {t.today.scheduledTitle}
              </h2>
              <div className="space-y-3">
                {scheduledHabits.map((habit) => {
                  const habitLogs = logLookup.get(habit.id);
                  const log = habitLogs?.get(selectedDate);
                  const streaks = calculateHabitStreaks(habit, habitLogs, todayKey);
                  const weeklyQuota = getWeeklyQuotaProgress(habit, habitLogs, weekDates);

                  return (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      category={categoryMap.get(habit.categoryId)}
                      log={log}
                      streaks={streaks}
                      weeklyQuota={weeklyQuota}
                      onToggleBoolean={() => onToggleBoolean(habit, selectedDate)}
                      onSetNumeric={(val) => onSetNumeric(habit, selectedDate, val)}
                      onEdit={() => onEditHabit(habit)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {optionalHabits.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
                {t.today.optionalTitle}
              </h2>
              <div className="space-y-3 opacity-85">
                {optionalHabits.map((habit) => {
                  const habitLogs = logLookup.get(habit.id);
                  const log = habitLogs?.get(selectedDate);
                  const streaks = calculateHabitStreaks(habit, habitLogs, todayKey);
                  const weeklyQuota = getWeeklyQuotaProgress(habit, habitLogs, weekDates);

                  return (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      category={categoryMap.get(habit.categoryId)}
                      log={log}
                      streaks={streaks}
                      weeklyQuota={weeklyQuota}
                      onToggleBoolean={() => onToggleBoolean(habit, selectedDate)}
                      onSetNumeric={(val) => onSetNumeric(habit, selectedDate, val)}
                      onEdit={() => onEditHabit(habit)}
                    />
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
