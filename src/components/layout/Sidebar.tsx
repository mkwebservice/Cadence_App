import {
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ListChecks,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import { NavView } from '../../types/habit';
import { useI18n } from '../../i18n/I18nContext';
import { useTheme } from '../../theme/ThemeContext';

interface SidebarProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  onCreateHabit: () => void;
}

export function Sidebar({ activeView, onNavigate, onCreateHabit }: SidebarProps) {
  const { t, lang, toggleLang } = useI18n();
  const { resolvedTheme, toggleTheme } = useTheme();

  const items: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'today', label: t.nav.today, icon: CheckCircle2 },
    { id: 'weekly', label: t.nav.weekly, icon: CalendarRange },
    { id: 'monthly', label: t.nav.monthly, icon: CalendarDays },
    { id: 'habits', label: t.nav.habits, icon: ListChecks },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  return (
    <aside className="hidden md:flex md:flex-col w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-surface-light dark:bg-surface-dark h-screen sticky top-0 px-4 py-5">
      {/* Brand */}
      <div className="flex items-center gap-3 px-2 mb-6">
        <div className="w-9 h-9 rounded-xl bg-slate-900 dark:bg-emerald-500/15 border border-slate-800 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none">
            <circle cx="16" cy="16" r="10.5" stroke="#334155" strokeWidth="2.5" />
            <path
              d="M16 5.5 A10.5 10.5 0 1 1 7.4 22"
              stroke="#10B981"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M12 16.3 L14.8 19.1 L20.5 13"
              stroke="#F8FAFC"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="leading-tight">
          <div className="font-semibold text-base tracking-tight text-slate-900 dark:text-slate-100">
            {t.appName}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.appTagline}</div>
        </div>
      </div>

      {/* Primary Action */}
      <button
        type="button"
        onClick={onCreateHabit}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950 font-medium text-sm shadow-sm transition-colors mb-5"
      >
        <Plus className="w-4 h-4" />
        <span>{t.actions.newHabit}</span>
      </button>

      {/* Navigation */}
      <nav className="flex-1 space-y-1" aria-label="Main navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick toggles */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 bg-subtle-light dark:bg-subtle-dark hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
          aria-label="Toggle theme"
        >
          {resolvedTheme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.settings.themeLight}</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-slate-500" />
              <span>{t.settings.themeDark}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={toggleLang}
          className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-subtle-light dark:bg-subtle-dark hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors uppercase tracking-wide"
          aria-label="Toggle language"
        >
          {lang === 'en' ? 'DE' : 'EN'}
        </button>
      </div>
    </aside>
  );
}
