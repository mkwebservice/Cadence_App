import {
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ListChecks,
  Settings,
} from 'lucide-react';
import { NavView } from '../../types/habit';
import { useI18n } from '../../i18n/I18nContext';

interface BottomNavProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
}

export function BottomNav({ activeView, onNavigate }: BottomNavProps) {
  const { t } = useI18n();

  const items: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'today', label: t.nav.today, icon: CheckCircle2 },
    { id: 'weekly', label: t.nav.weekly, icon: CalendarRange },
    { id: 'monthly', label: t.nav.monthly, icon: CalendarDays },
    { id: 'habits', label: t.nav.habits, icon: ListChecks },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-light/95 dark:bg-surface-dark/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800/80 pb-safe"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-5 px-1 pt-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl min-h-[48px] transition-colors ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
