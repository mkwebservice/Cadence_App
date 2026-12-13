import { Sparkles, Trash2, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';

interface DemoBannerProps {
  onClearDemo: () => void;
  onDismiss: () => void;
}

export function DemoBanner({ onClearDemo, onDismiss }: DemoBannerProps) {
  const { t } = useI18n();

  return (
    <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 text-sm">
      <div className="flex items-start sm:items-center gap-2.5 text-emerald-900 dark:text-emerald-200">
        <Sparkles className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-emerald-600 dark:text-emerald-400" />
        <p className="text-xs sm:text-sm leading-snug">{t.demoBanner.text}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={onClearDemo}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/50 dark:hover:bg-emerald-900/40 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t.demoBanner.clear}</span>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="p-1.5 rounded-lg text-emerald-700/70 dark:text-emerald-300/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
          aria-label={t.demoBanner.dismiss}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
