import { useMemo, useState } from 'react';
import { CalendarRange, Check, ChevronLeft, ChevronRight, Minus } from 'lucide-react';
import { Category, Habit } from '../../types/habit';
import { addDays, getTodayKey, getWeekDates, parseDateKey } from '../../domain/dates';
import { getWeeklySummary, LogLookup } from '../../domain/analytics';
import {
  getLogCompletionRatio,
  isHabitScheduledOnDate,
  isLogCompleted,
} from '../../domain/schedule';
import { useI18n } from '../../i18n/I18nContext';
import { formatShortDate, getCategoryDisplayName } from '../../i18n/translations';
import { ProgressRing } from '../common/ProgressRing';
import { CategoryBadge } from '../common/CategoryBadge';
import { EmptyState } from '../common/EmptyState';

interface WeeklyViewProps {
  habits: Habit[];
  categories: Category[];
  logLookup: LogLookup;
  onToggleBoolean: (habit: Habit, date: string) => void;
  onSetNumeric: (habit: Habit, date: string, value: number) => void;
}

export function WeeklyView({
  habits,
  categories,
  logLookup,
  onToggleBoolean,
  onSetNumeric,
}: WeeklyViewProps) {
  const { t, lang } = useI18n();
  const todayKey = getTodayKey();
  const [anchorDate, setAnchorDate] = useState(todayKey);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);
  const isCurrentWeek = weekDates.includes(todayKey);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const summary = useMemo(
    () => getWeeklySummary(habits, logLookup, categories, weekDates),
    [habits, logLookup, categories, weekDates]
  );

  const visibleRows = useMemo(() => {
    if (selectedCategoryId === 'all') return summary.habitRows;
    return summary.habitRows.filter((r) => r.habit.categoryId === selectedCategoryId);
  }, [summary.habitRows, selectedCategoryId]);

  const handleCellClick = (habit: Habit, dateStr: string) => {
    const existing = logLookup.get(habit.id)?.get(dateStr);
    if (habit.trackingType === 'boolean') {
      onToggleBoolean(habit, dateStr);
    } else {
      const done = isLogCompleted(habit, existing);
      onSetNumeric(habit, dateStr, done ? 0 : habit.targetValue);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Week Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.weekly.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.weekly.subtitle}</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, -7))}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Previous week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
            {formatShortDate(weekDates[0], lang)} – {formatShortDate(weekDates[6], lang)}
          </span>
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, 7))}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Next week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {!isCurrentWeek && (
            <button
              type="button"
              onClick={() => setAnchorDate(todayKey)}
              className="ml-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-subtle-light dark:bg-subtle-dark text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              {t.actions.thisWeekJump}
            </button>
          )}
        </div>
      </div>

      {/* Overview KPI + Category Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Overall Score Card */}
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
              {t.weekly.weeklyScore}
            </div>
            <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {summary.totalCompleted} / {summary.totalTarget}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.weekly.checkIns}</div>
          </div>
        </div>

        {/* Category Balance */}
        <div className="lg:col-span-2 rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3.5">
            {t.weekly.categoryBalance}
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
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {cp.completedUnits}/{cp.targetUnits}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategoryId('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            selectedCategoryId === 'all'
              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
              : 'bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          {t.today.allCategories}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategoryId(cat.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
              selectedCategoryId === cat.id
                ? 'border-transparent text-white'
                : 'bg-surface-light dark:bg-surface-dark border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            style={selectedCategoryId === cat.id ? { backgroundColor: cat.color } : undefined}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: selectedCategoryId === cat.id ? '#FFF' : cat.color }}
            />
            <span>{getCategoryDisplayName(cat, lang)}</span>
          </button>
        ))}
      </div>

      {/* 7-Day Interactive Matrix */}
      {visibleRows.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="w-6 h-6" />}
          title={t.weekly.emptyTitle}
          description={t.weekly.emptyDesc}
        />
      ) : (
        <section className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 shadow-card dark:shadow-card-dark overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.weekly.matrixTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.weekly.matrixHint}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="text-left py-3 pl-4 pr-2 w-[30%]">{t.weekly.habitCol}</th>
                  {weekDates.map((d, idx) => {
                    const isToday = d === todayKey;
                    const dayNum = parseDateKey(d).getDate();
                    return (
                      <th key={d} className="py-3 px-0.5 text-center">
                        <div
                          className={`inline-flex flex-col items-center px-1.5 py-1 rounded-xl ${
                            isToday
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : ''
                          }`}
                        >
                          <span>{t.weekdaysShort[idx]}</span>
                          <span className="text-xs font-bold tabular-nums mt-0.5">{dayNum}</span>
                        </div>
                      </th>
                    );
                  })}
                  <th className="text-right py-3 pl-2 pr-4">{t.weekly.progressCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {visibleRows.map((row) => {
                  const cat = categoryMap.get(row.habit.categoryId);
                  const accent = cat?.color || '#10B981';
                  const habitLogs = logLookup.get(row.habit.id);

                  return (
                    <tr
                      key={row.habit.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20 transition-colors"
                    >
                      <td className="py-3 pl-4 pr-2">
                        <div className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate max-w-[180px] lg:max-w-[220px]">
                          {row.habit.title}
                        </div>
                        <div className="mt-1">
                          <CategoryBadge category={cat} size="xs" />
                        </div>
                      </td>

                      {weekDates.map((dateStr) => {
                        const log = habitLogs?.get(dateStr);
                        const done = isLogCompleted(row.habit, log);
                        const ratio = getLogCompletionRatio(row.habit, log);
                        const scheduled = isHabitScheduledOnDate(row.habit, dateStr);
                        const isPartial = !done && ratio > 0;

                        return (
                          <td key={dateStr} className="py-3 px-0.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleCellClick(row.habit, dateStr)}
                              title={`${row.habit.title} — ${dateStr}`}
                              className={`mx-auto w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-all ${
                                done
                                  ? 'text-white shadow-sm hover:opacity-90'
                                  : isPartial
                                  ? 'border-2 text-slate-700 dark:text-slate-200 font-semibold text-[10px] tabular-nums'
                                  : scheduled
                                  ? 'border border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 text-transparent'
                                  : 'text-slate-300 dark:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                              style={
                                done
                                  ? { backgroundColor: accent }
                                  : isPartial
                                  ? { borderColor: accent, backgroundColor: `${accent}20` }
                                  : undefined
                              }
                            >
                              {done ? (
                                <Check className="w-4 h-4 stroke-[2.75]" />
                              ) : isPartial ? (
                                <span>{Math.round(ratio * 100)}%</span>
                              ) : !scheduled ? (
                                <Minus className="w-3.5 h-3.5" />
                              ) : null}
                            </button>
                          </td>
                        );
                      })}

                      <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${
                            row.isQuotaMet
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-subtle-light dark:bg-subtle-dark text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {row.completedCount}/{row.targetCount}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
