import React, { useEffect, useState } from 'react';
import { Category, Habit, ScheduleConfig, TrackingType } from '../../types/habit';
import { HabitInput } from '../../db/database';
import { useI18n } from '../../i18n/I18nContext';
import { getCategoryDisplayName } from '../../i18n/translations';
import { Modal } from '../common/Modal';
import { CategoryIcon } from '../common/CategoryBadge';

interface HabitFormModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  initialHabit?: Habit | null;
  onSave: (input: HabitInput) => Promise<void>;
}

export function HabitFormModal({
  open,
  onClose,
  categories,
  initialHabit,
  onSave,
}: HabitFormModalProps) {
  const { t, lang } = useI18n();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [trackingType, setTrackingType] = useState<TrackingType>('boolean');
  const [targetValue, setTargetValue] = useState('30');
  const [unit, setUnit] = useState('min');
  const [scheduleType, setScheduleType] = useState<ScheduleConfig['type']>('daily');
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [timesPerWeek, setTimesPerWeek] = useState(3);
  const [goalStatement, setGoalStatement] = useState('');
  const [goalTargetPercent, setGoalTargetPercent] = useState(80);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialHabit) {
      setTitle(initialHabit.title);
      setDescription(initialHabit.description);
      setCategoryId(initialHabit.categoryId);
      setTrackingType(initialHabit.trackingType);
      setTargetValue(String(initialHabit.targetValue || 1));
      setUnit(initialHabit.unit || 'min');
      setScheduleType(initialHabit.schedule.type);
      if (initialHabit.schedule.type === 'weekdays') {
        setWeekdays(initialHabit.schedule.days);
      } else {
        setWeekdays([1, 2, 3, 4, 5]);
      }
      if (initialHabit.schedule.type === 'weekly_quota') {
        setTimesPerWeek(initialHabit.schedule.timesPerWeek);
      } else {
        setTimesPerWeek(3);
      }
      setGoalStatement(initialHabit.goalStatement);
      setGoalTargetPercent(initialHabit.goalTargetPercent || 80);
    } else {
      setTitle('');
      setDescription('');
      setCategoryId(categories[0]?.id || '');
      setTrackingType('boolean');
      setTargetValue('30');
      setUnit('min');
      setScheduleType('daily');
      setWeekdays([1, 2, 3, 4, 5]);
      setTimesPerWeek(3);
      setGoalStatement('');
      setGoalTargetPercent(80);
    }
  }, [open, initialHabit, categories]);

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(t.form.validationTitle);
      return;
    }
    if (scheduleType === 'weekdays' && weekdays.length === 0) {
      setError(t.form.validationWeekdays);
      return;
    }

    const schedule: ScheduleConfig =
      scheduleType === 'daily'
        ? { type: 'daily' }
        : scheduleType === 'weekdays'
        ? { type: 'weekdays', days: weekdays }
        : { type: 'weekly_quota', timesPerWeek };

    setSaving(true);
    try {
      await onSave({
        id: initialHabit?.id,
        title,
        description,
        categoryId: categoryId || categories[0]?.id || 'cat_health',
        trackingType,
        targetValue: trackingType === 'boolean' ? 1 : Math.max(1, Number(targetValue) || 1),
        unit: trackingType === 'numeric' ? unit : undefined,
        schedule,
        goalStatement,
        goalTargetPercent,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialHabit ? t.form.editTitle : t.form.createTitle}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.form.titleLabel} *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.form.titlePlaceholder}
            autoFocus
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Short Description */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {t.form.descLabel}
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.form.descPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            {t.form.categoryLabel}
          </label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const selected = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                    selected
                      ? 'border-transparent text-white shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  style={selected ? { backgroundColor: cat.color } : undefined}
                >
                  <CategoryIcon icon={cat.icon} className="w-3.5 h-3.5" />
                  <span>{getCategoryDisplayName(cat, lang)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tracking Type */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            {t.form.trackingTypeLabel}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(['boolean', 'numeric'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTrackingType(mode)}
                className={`px-3.5 py-2.5 rounded-xl text-left text-xs font-medium border transition-all ${
                  trackingType === mode
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                {mode === 'boolean' ? t.form.booleanType : t.form.numericType}
              </button>
            ))}
          </div>

          {trackingType === 'numeric' && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t.form.targetValueLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t.form.unitLabel}
                </label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder={t.form.unitPlaceholder}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Regular Plan (Schedule) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            {t.form.scheduleLabel}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['daily', t.form.scheduleDaily],
                ['weekdays', t.form.scheduleWeekdays],
                ['weekly_quota', t.form.scheduleQuota],
              ] as const
            ).map(([type, label]) => (
              <button
                key={type}
                type="button"
                onClick={() => setScheduleType(type)}
                className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-all text-center ${
                  scheduleType === type
                    ? 'border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {scheduleType === 'weekdays' && (
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {t.weekdaysShort.map((label, idx) => {
                const isoDay = idx + 1;
                const active = weekdays.includes(isoDay);
                return (
                  <button
                    key={isoDay}
                    type="button"
                    onClick={() => toggleWeekday(isoDay)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {scheduleType === 'weekly_quota' && (
            <div className="mt-3 flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-subtle-light dark:bg-subtle-dark">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.form.timesPerWeekLabel}
              </span>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTimesPerWeek(n)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${
                      timesPerWeek === n
                        ? 'bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Goal & Consistency Target */}
        <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.form.goalLabel}
            </label>
            <input
              type="text"
              value={goalStatement}
              onChange={(e) => setGoalStatement(e.target.value)}
              placeholder={t.form.goalPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.form.goalTargetLabel}
              </label>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {goalTargetPercent}%
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={100}
              step={5}
              value={goalTargetPercent}
              onChange={(e) => setGoalTargetPercent(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl text-sm font-medium bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 transition-colors disabled:opacity-50"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </Modal>
  );
}
