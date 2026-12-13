import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Flame,
  Target,
  Trophy,
} from 'lucide-react';
import { Category, Habit } from '../../types/habit';
import {
  getMonthCalendarGrid,
  getTodayKey,
  parseDateKey,
} from '../../domain/dates';
import { getMonthlySummary, GoalStatus, LogLookup } from '../../domain/analytics';
import { isHabitScheduledOnDate, isLogCompleted } from '../../domain/schedule';
import { useI18n } from '../../i18n/I18nContext';
import {
  formatFullDate,
  formatMonthYear,
  getCategoryDisplayName,
} from '../../i18n/translations';
import { ProgressRing } from '../common/ProgressRing';
import { CategoryBadge } from '../common/CategoryBadge';

interface MonthlyViewProps {
  habits: Habit[];
  categories: Category[];
  logLookup: LogLookup;
}

function getHeatClasses(intensity: number, isFuture: boolean): string {
  if (isFuture) {
    return 'bg-slate-50/70 dark:bg-slate-900/40 text-slate-400 dark:text-slate-600';
  }
  if (intensity <= 0) {
    return 'bg-slate-100/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400';
  }
  if (intensity < 0.4) {
    return 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200';
  }
  if (intensity < 0.75) {
    return 'bg-emerald-300/80 dark:bg-emerald-800/80 text-emerald-950 dark:text-emerald-100';
  }
  if (intensity < 1) {
    return 'bg-emerald-400 dark:bg-emerald-600 text-white';
  }
  return 'bg-emerald-500 dark:bg-emerald-500 text-white shadow-sm';
}

function getStatusBadgeClasses(status: GoalStatus): string {
  switch (status) {
    case 'reached':
      return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60';
    case 'on_track':
      return 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200/70 dark:border-blue-800/60';
    case 'needs_attention':
      return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/60';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700';
  }
}

export function MonthlyView({ habits, categories, logLookup }: MonthlyViewProps) {
  const { t, lang } = useI18n();
  const todayKey = getTodayKey();
  const todayParsed = parseDateKey(todayKey);

  const [year, setYear] = useState(todayParsed.getFullYear());
  const [monthIndex0, setMonthIndex0] = useState(todayParsed.getMonth());
  const [selectedDay, setSelectedDay] = useState(todayKey);

  const isCurrentMonth =
    year === todayParsed.getFullYear() && monthIndex0 === todayParsed.getMonth();

  const shiftMonth = (delta: number) => {
    const next = new Date(year, monthIndex0 + delta, 1, 12, 0, 0);
    setYear(next.getFullYear());
    setMonthIndex0(next.getMonth());
  };

  const jumpToCurrentMonth = () => {
    setYear(todayParsed.getFullYear());
    setMonthIndex0(todayParsed.getMonth());
    setSelectedDay(todayKey);
  };

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const summary = useMemo(
    () => getMonthlySummary(habits, logLookup, categories, year, monthIndex0, todayKey),
    [habits, logLookup, categories, year, monthIndex0, todayKey]
  );

  const calendarCells = useMemo(
    () => getMonthCalendarGrid(year, monthIndex0),
    [year, monthIndex0]
  );

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived && !h.deletedAt),
    [habits]
  );

  const selectedDayItems = useMemo(() => {
    return activeHabits
      .map((habit) => {
        const log = logLookup.get(habit.id)?.get(selectedDay);
        const scheduled = isHabitScheduledOnDate(habit, selectedDay);
        const done = isLogCompleted(habit, log);
        return { habit, log, scheduled, done };
      })
      .filter((item) => item.scheduled || item.done || (item.log && item.log.value > 0));
  }, [activeHabits, logLookup, selectedDay]);

  return (
    <div className="space-y-6">
      {/* Header & Month Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.monthly.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.monthly.subtitle}</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 capitalize min-w-[124px] text-center">
            {formatMonthYear(year, monthIndex0, lang)}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={jumpToCurrentMonth}
              className="ml-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-subtle-light dark:bg-subtle-dark text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {t.actions.thisMonthJump}
            </button>
          )}
        </div>
      </div>

      {/* Top KPI + Monthly Category Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark flex items-center gap-5">
          <ProgressRing
            percent={summary.overallPercent}
            size={80}
            strokeWidth={7}
            color="#10B981"
            label={
              <span className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {summary.overallPercent}%
              </span>
            }
          />
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.monthly.monthlyScore}
            </div>
            <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {summary.totalCheckIns}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t.monthly.totalCheckIns}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3.5">
            {t.monthly.categoryBalance}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {summary.categoryProgress
              .filter((cp) => cp.habitCount > 0)
              .map((cp) => {
                const cat = categoryMap.get(cp.categoryId);
                if (!cat) return null;
                return (
                  <div key={cat.id} className="space-y-1.5 min-w-0">
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-200 leading-snug">
                        {getCategoryDisplayName(cat, lang)}
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                        {cp.percent}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${cp.percent}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Calendar Heatmap + Selected Day Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <section className="lg:col-span-3 rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.monthly.heatmapTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.monthly.heatmapHint}</p>
            </div>
            {/* Legend */}
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400">
              <span>{t.monthly.less}</span>
              <span className="w-3 h-3 rounded bg-slate-100 dark:bg-slate-800" />
              <span className="w-3 h-3 rounded bg-emerald-100 dark:bg-emerald-950" />
              <span className="w-3 h-3 rounded bg-emerald-300 dark:bg-emerald-800" />
              <span className="w-3 h-3 rounded bg-emerald-500" />
              <span>{t.monthly.more}</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-1.5">
            {t.weekdaysShort.map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-semibold text-slate-400 py-1"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              if (!cell.inCurrentMonth) {
                return <div key={cell.date} className="aspect-square rounded-xl" />;
              }
              const stat = summary.dayStats.get(cell.date);
              const isSelected = selectedDay === cell.date;
              const isToday = cell.date === todayKey;

              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setSelectedDay(cell.date)}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-semibold tabular-nums transition-all ${getHeatClasses(
                    stat?.intensity ?? 0,
                    stat?.isFuture ?? false
                  )} ${
                    isSelected
                      ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 scale-[1.03]'
                      : isToday
                      ? 'ring-2 ring-emerald-500/70'
                      : 'hover:opacity-85'
                  }`}
                >
                  <span>{cell.dayOfMonth}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Details */}
        <section className="lg:col-span-2 rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark flex flex-col">
          <div className="mb-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {t.monthly.selectedDay}
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 capitalize">
              {formatFullDate(selectedDay, lang)}
            </div>
          </div>

          {selectedDayItems.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 my-auto text-center py-6">
              {t.monthly.noScheduledDay}
            </p>
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-[300px] pr-1">
              {selectedDayItems.map(({ habit, log, done }) => {
                const cat = categoryMap.get(habit.categoryId);
                return (
                  <div
                    key={habit.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-subtle-light/60 dark:bg-subtle-dark/50"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {done ? (
                        <CheckCircle2
                          className="w-4 h-4 shrink-0"
                          style={{ color: cat?.color || '#10B981' }}
                        />
                      ) : (
                        <Circle className="w-4 h-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      )}
                      <span
                        className={`text-xs font-medium truncate ${
                          done
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {habit.title}
                      </span>
                    </div>
                    {habit.trackingType === 'numeric' && (
                      <span className="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {log?.value ?? 0}/{habit.targetValue} {habit.unit}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Per-Habit Goals & Monthly Progress */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 px-1">
          {t.monthly.goalsTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {summary.habitStats.map((stat) => {
            const cat = categoryMap.get(stat.habit.categoryId);
            const accent = cat?.color || '#10B981';
            const streakUnit =
              stat.streaks.unit === 'weeks' ? t.today.streakWeeks : t.today.streakDays;

            return (
              <div
                key={stat.habit.id}
                className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {stat.habit.title}
                      </h3>
                      <CategoryBadge category={cat} size="xs" />
                    </div>
                    {stat.habit.goalStatement && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <Target className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span>{stat.habit.goalStatement}</span>
                      </p>
                    )}
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${getStatusBadgeClasses(
                      stat.status
                    )}`}
                  >
                    {t.monthly.status[stat.status]}
                  </span>
                </div>

                {/* Progress Bar with Target Marker */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {stat.actualPercent}%
                      <span className="font-normal text-slate-400 ml-1.5">
                        ({stat.completedCount}/{stat.expectedCount})
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {t.monthly.targetLabel}: {stat.goalTargetPercent}%
                    </span>
                  </div>

                  <div className="relative h-2.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${stat.actualPercent}%`,
                        backgroundColor: accent,
                      }}
                    />
                    <div
                      className="absolute top-[-3px] bottom-[-3px] w-0.5 rounded-full bg-slate-900/70 dark:bg-white/80"
                      style={{ left: `${stat.goalTargetPercent}%` }}
                      title={`${t.monthly.targetLabel}: ${stat.goalTargetPercent}%`}
                    />
                  </div>
                </div>

                {/* Streak Footer */}
                <div className="flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Flame className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {t.monthly.currentStreak}:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {stat.streaks.currentStreak}
                        {streakUnit.split(' ')[0]}
                      </strong>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Trophy className="w-3.5 h-3.5 text-emerald-500" />
                    <span>
                      {t.monthly.bestStreak}:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {stat.streaks.bestStreak}
                        {streakUnit.split(' ')[0]}
                      </strong>
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
