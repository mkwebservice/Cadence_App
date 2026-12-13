import { useState } from 'react';
import { Check, Flame, Minus, Pencil, Plus, Target } from 'lucide-react';
import { Category, Habit, HabitLog } from '../../types/habit';
import { StreakInfo } from '../../domain/analytics';
import { getLogCompletionRatio, isLogCompleted, WeeklyQuotaStatus } from '../../domain/schedule';
import { useI18n } from '../../i18n/I18nContext';
import { formatScheduleSummary } from '../../i18n/translations';
import { CategoryBadge } from '../common/CategoryBadge';

interface HabitCardProps {
  habit: Habit;
  category?: Category;
  log?: HabitLog;
  streaks: StreakInfo;
  weeklyQuota: WeeklyQuotaStatus;
  onToggleBoolean: () => void;
  onSetNumeric: (value: number) => void;
  onEdit: () => void;
}

function getSmartStep(targetValue: number): number {
  if (targetValue >= 1000) return 250;
  if (targetValue >= 100) return 25;
  if (targetValue >= 30) return 15;
  if (targetValue >= 10) return 5;
  return 1;
}

export function HabitCard({
  habit,
  category,
  log,
  streaks,
  weeklyQuota,
  onToggleBoolean,
  onSetNumeric,
  onEdit,
}: HabitCardProps) {
  const { t, lang } = useI18n();
  const [editingNumber, setEditingNumber] = useState(false);
  const [draftVal, setDraftVal] = useState('');

  const completed = isLogCompleted(habit, log);
  const currentValue = log && !log.deletedAt ? log.value : 0;
  const ratio = getLogCompletionRatio(habit, log);
  const accent = category?.color || '#10B981';
  const step = getSmartStep(habit.targetValue);

  const openCustomInput = () => {
    setDraftVal(String(currentValue));
    setEditingNumber(true);
  };

  const commitCustomInput = () => {
    const parsed = Number(draftVal.replace(',', '.'));
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onSetNumeric(parsed);
    }
    setEditingNumber(false);
  };

  return (
    <div
      className={`group relative rounded-2xl border transition-all duration-200 bg-surface-light dark:bg-surface-dark shadow-card dark:shadow-card-dark ${
        completed
          ? 'border-emerald-200/90 dark:border-emerald-800/60'
          : 'border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      <div className="p-4 flex items-start gap-3.5">
        {/* Left Check Action (Boolean 1-tap or Numeric Complete toggle) */}
        <button
          type="button"
          onClick={() => {
            if (habit.trackingType === 'boolean') {
              onToggleBoolean();
            } else {
              onSetNumeric(completed ? 0 : habit.targetValue);
            }
          }}
          aria-label={completed ? `Uncheck ${habit.title}` : `Complete ${habit.title}`}
          className={`mt-0.5 w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center border-2 transition-all ${
            completed
              ? 'text-white border-transparent animate-check-pop shadow-sm'
              : 'border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 text-transparent'
          }`}
          style={completed ? { backgroundColor: accent } : undefined}
        >
          <Check className="w-5 h-5 stroke-[2.75]" />
        </button>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={`font-semibold text-[15px] leading-snug transition-colors ${
                    completed
                      ? 'text-slate-500 dark:text-slate-400 line-through decoration-slate-300 dark:decoration-slate-600'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {habit.title}
                </h3>
                <CategoryBadge category={category} size="xs" />
              </div>

              {habit.description && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {habit.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onEdit}
              className="p-2 -mr-1.5 -mt-1 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all shrink-0"
              aria-label={`${t.actions.edit} ${habit.title}`}
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>

          {/* Numeric Progress Controls */}
          {habit.trackingType === 'numeric' && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {editingNumber ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitCustomInput();
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="number"
                        min={0}
                        step="any"
                        autoFocus
                        value={draftVal}
                        onChange={(e) => setDraftVal(e.target.value)}
                        onBlur={commitCustomInput}
                        className="w-20 px-2 py-1 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <span className="text-xs text-slate-500">
                        / {habit.targetValue} {habit.unit}
                      </span>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={openCustomInput}
                      className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 hover:underline"
                    >
                      {currentValue} / {habit.targetValue} {habit.unit}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetNumeric(Math.max(0, currentValue - step))}
                    disabled={currentValue <= 0}
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
                    aria-label={`Decrease ${habit.title}`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetNumeric(currentValue + step)}
                    className="h-8 px-2.5 rounded-lg flex items-center gap-1 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors tabular-nums"
                    aria-label={`Add ${step} ${habit.unit || ''} to ${habit.title}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{step}</span>
                  </button>
                </div>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round(ratio * 100)}%`,
                    backgroundColor: accent,
                  }}
                />
              </div>
            </div>
          )}

          {/* Meta Footer: Schedule, Weekly Quota, Streak & Goal */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-subtle-light dark:bg-subtle-dark font-medium text-slate-600 dark:text-slate-300">
              {formatScheduleSummary(habit.schedule, lang)}
            </span>

            {habit.schedule.type === 'weekly_quota' && (
              <span
                className={`inline-flex items-center font-medium tabular-nums ${
                  weeklyQuota.isQuotaMet
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {weeklyQuota.completedCount}/{weeklyQuota.targetCount} {t.today.thisWeekProgress}
              </span>
            )}

            {streaks.currentStreak > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400 tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                <span>
                  {streaks.currentStreak}
                  {streaks.unit === 'weeks' ? t.today.streakWeeks : t.today.streakDays}
                </span>
              </span>
            )}

            {habit.goalStatement && (
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 truncate max-w-full">
                <Target className="w-3 h-3 shrink-0" />
                <span className="truncate">{habit.goalStatement}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
