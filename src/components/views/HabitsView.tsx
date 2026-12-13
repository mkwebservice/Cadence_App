import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  FolderCog,
  ListChecks,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { Category, Habit } from '../../types/habit';
import { useI18n } from '../../i18n/I18nContext';
import { formatScheduleSummary, getCategoryDisplayName } from '../../i18n/translations';
import { CategoryBadge } from '../common/CategoryBadge';
import { EmptyState } from '../common/EmptyState';

interface HabitsViewProps {
  habits: Habit[];
  categories: Category[];
  onCreateHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onArchiveToggle: (habit: Habit) => void;
  onDeleteHabit: (habit: Habit) => void;
  onManageCategories: () => void;
}

export function HabitsView({
  habits,
  categories,
  onCreateHabit,
  onEditHabit,
  onArchiveToggle,
  onDeleteHabit,
  onManageCategories,
}: HabitsViewProps) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const visibleHabits = useMemo(() => {
    return habits
      .filter((h) => !h.deletedAt && (tab === 'active' ? !h.archived : h.archived))
      .filter((h) => categoryFilter === 'all' || h.categoryId === categoryFilter);
  }, [habits, tab, categoryFilter]);

  const activeCount = habits.filter((h) => !h.deletedAt && !h.archived).length;
  const archivedCount = habits.filter((h) => !h.deletedAt && h.archived).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.habits.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.habits.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onManageCategories}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-surface-light dark:bg-surface-dark text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <FolderCog className="w-4 h-4" />
            <span>{t.actions.manageCategories}</span>
          </button>
          <button
            type="button"
            onClick={onCreateHabit}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t.actions.newHabit}</span>
          </button>
        </div>
      </div>

      {/* Tabs + Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-subtle-light dark:bg-subtle-dark self-start">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'active'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t.habits.activeTab} ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('archived')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'archived'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {t.habits.archivedTab} ({archivedCount})
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'bg-surface-light dark:bg-surface-dark border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.today.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border ${
                categoryFilter === cat.id
                  ? 'border-transparent text-white'
                  : 'bg-surface-light dark:bg-surface-dark border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              style={categoryFilter === cat.id ? { backgroundColor: cat.color } : undefined}
            >
              <span>{getCategoryDisplayName(cat, lang)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Habit List */}
      {visibleHabits.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="w-6 h-6" />}
          title={tab === 'active' ? t.habits.emptyActiveTitle : t.habits.emptyArchivedTitle}
          description={tab === 'active' ? t.habits.emptyActiveDesc : t.habits.emptyArchivedDesc}
          action={
            tab === 'active' ? (
              <button
                type="button"
                onClick={onCreateHabit}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                <span>{t.actions.newHabit}</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleHabits.map((habit) => {
            const cat = categoryMap.get(habit.categoryId);
            return (
              <div
                key={habit.id}
                className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">
                        {habit.title}
                      </h3>
                      <CategoryBadge category={cat} size="xs" />
                    </div>
                  </div>

                  {habit.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {habit.description}
                    </p>
                  )}

                  {habit.goalStatement && (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-subtle-light/70 dark:bg-subtle-dark/60 text-xs text-slate-700 dark:text-slate-300">
                      <Target className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{habit.goalStatement}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    <span className="px-2 py-0.5 rounded-md bg-subtle-light dark:bg-subtle-dark font-medium text-slate-700 dark:text-slate-300">
                      {formatScheduleSummary(habit.schedule, lang)}
                    </span>
                    {habit.trackingType === 'numeric' && (
                      <span className="px-2 py-0.5 rounded-md bg-subtle-light dark:bg-subtle-dark font-medium text-slate-700 dark:text-slate-300">
                        {habit.targetValue} {habit.unit}
                      </span>
                    )}
                    <span>
                      {t.habits.targetCompletion}: {habit.goalTargetPercent}%
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-1.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onEditHabit(habit)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{t.actions.edit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onArchiveToggle(habit)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {habit.archived ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        <span>{t.actions.restore}</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        <span>{t.actions.archive}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t.habits.confirmDelete)) {
                        onDeleteHabit(habit);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.actions.delete}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
