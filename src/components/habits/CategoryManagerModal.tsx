import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Category, CategoryIconKey } from '../../types/habit';
import { saveCategory, softDeleteCategory } from '../../db/database';
import { DEFAULT_CATEGORY_IDS } from '../../db/seed';
import { useI18n } from '../../i18n/I18nContext';
import { getCategoryDisplayName } from '../../i18n/translations';
import { Modal } from '../common/Modal';
import { CategoryIcon } from '../common/CategoryBadge';

interface CategoryManagerModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
}

const PRESET_COLORS = [
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#06B6D4',
  '#F97316',
  '#6366F1',
];

const PRESET_ICONS: CategoryIconKey[] = [
  'sparkles',
  'heart',
  'briefcase',
  'book',
  'dumbbell',
  'brain',
  'target',
  'leaf',
  'flame',
  'sun',
];

export function CategoryManagerModal({
  open,
  onClose,
  categories,
}: CategoryManagerModalProps) {
  const { t, lang } = useI18n();
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[3]);
  const [icon, setIcon] = useState<CategoryIconKey>('sparkles');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await saveCategory({ name: name.trim(), color, icon });
    setName('');
  };

  const handleDelete = async (cat: Category) => {
    if (cat.isDefault) return;
    if (window.confirm(t.categories.deleteConfirm)) {
      await softDeleteCategory(cat.id, DEFAULT_CATEGORY_IDS.HEALTH);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.categories.title}
      subtitle={t.categories.subtitle}
    >
      <div className="space-y-5">
        {/* Existing Categories */}
        <div className="space-y-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-subtle-light/50 dark:bg-subtle-dark/40"
            >
              <div className="flex items-center gap-3">
                <span
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: cat.color }}
                >
                  <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {getCategoryDisplayName(cat, lang)}
                  </div>
                </div>
              </div>

              {cat.isDefault ? (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {t.categories.defaultBadge}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  aria-label={`${t.actions.delete} ${cat.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Add Custom Category */}
        <form
          onSubmit={handleAdd}
          className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.categories.namePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
              {t.categories.colorLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    color === hex ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Color ${hex}`}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
              {t.categories.iconLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_ICONS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setIcon(key)}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
                    icon === key
                      ? 'border-transparent text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  style={icon === key ? { backgroundColor: color } : undefined}
                  aria-label={`Icon ${key}`}
                >
                  <CategoryIcon icon={key} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 text-sm font-medium disabled:opacity-40 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t.actions.addCategory}</span>
          </button>
        </form>
      </div>
    </Modal>
  );
}
