import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Moon, Plus, Sun } from 'lucide-react';
import { Habit, NavView } from './types/habit';
import {
  db,
  HabitInput,
  saveHabit,
  setHabitArchived,
  setNumericHabitLog,
  softDeleteHabit,
  toggleBooleanHabitLog,
} from './db/database';
import { clearDemoData, initializeDatabase } from './db/seed';
import { buildLogLookup } from './domain/analytics';
import { useI18n } from './i18n/I18nContext';
import { useTheme } from './theme/ThemeContext';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { DemoBanner } from './components/layout/DemoBanner';
import { TodayView } from './components/views/TodayView';
import { WeeklyView } from './components/views/WeeklyView';
import { MonthlyView } from './components/views/MonthlyView';
import { HabitsView } from './components/views/HabitsView';
import { SettingsView } from './components/views/SettingsView';
import { HabitFormModal } from './components/habits/HabitFormModal';
import { CategoryManagerModal } from './components/habits/CategoryManagerModal';

export function App() {
  const { t, lang, toggleLang } = useI18n();
  const { resolvedTheme, toggleTheme } = useTheme();

  const [ready, setReady] = useState(false);
  const [activeView, setActiveView] = useState<NavView>('today');
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  useEffect(() => {
    initializeDatabase()
      .catch((err) => console.error('Failed to initialize DB:', err))
      .finally(() => setReady(true));
  }, []);

  const categories = useLiveQuery(
    async () => {
      const rows = await db.categories.orderBy('sortOrder').toArray();
      return rows.filter((c) => !c.deletedAt);
    },
    [],
    []
  );

  const habits = useLiveQuery(
    async () => {
      const rows = await db.habits.toArray();
      return rows
        .filter((h) => !h.deletedAt)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    [],
    []
  );

  const logs = useLiveQuery(
    async () => {
      const rows = await db.logs.toArray();
      return rows.filter((l) => !l.deletedAt);
    },
    [],
    []
  );

  const demoBannerDismissed = useLiveQuery(
    async () => {
      const rec = await db.meta.get('demo_banner_dismissed');
      return rec?.value === 'true';
    },
    [],
    false
  );

  const logLookup = useMemo(() => buildLogLookup(logs), [logs]);
  const hasDemoHabits = useMemo(() => habits.some((h) => h.isDemo), [habits]);

  const openCreateHabit = () => {
    setEditingHabit(null);
    setHabitModalOpen(true);
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setHabitModalOpen(true);
  };

  const handleSaveHabit = async (input: HabitInput) => {
    await saveHabit(input);
  };

  const handleDismissDemoBanner = async () => {
    await db.meta.put({ key: 'demo_banner_dismissed', value: 'true' });
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas-light dark:bg-canvas-dark text-slate-500 text-sm">
        Loading Cadence...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-canvas-light dark:bg-canvas-dark text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        onCreateHabit={openCreateHabit}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 pt-safe bg-canvas-light/90 dark:bg-canvas-dark/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/70 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-slate-900 dark:bg-emerald-500/15 border border-slate-800 dark:border-emerald-500/30 flex items-center justify-center">
              <svg viewBox="0 0 32 32" className="w-4 h-4" fill="none">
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
            <span className="font-bold text-base tracking-tight">{t.appName}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300"
              aria-label="Toggle language"
            >
              {lang === 'en' ? 'DE' : 'EN'}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={openCreateHabit}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold"
              aria-label={t.actions.newHabit}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable View Container */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-12">
          {hasDemoHabits && !demoBannerDismissed && (
            <DemoBanner
              onClearDemo={() => {
                clearDemoData();
              }}
              onDismiss={handleDismissDemoBanner}
            />
          )}

          {activeView === 'today' && (
            <TodayView
              habits={habits}
              categories={categories}
              logLookup={logLookup}
              onToggleBoolean={(habit, date) => {
                toggleBooleanHabitLog(habit, date);
              }}
              onSetNumeric={(habit, date, value) => {
                setNumericHabitLog(habit, date, value);
              }}
              onEditHabit={openEditHabit}
              onCreateHabit={openCreateHabit}
            />
          )}

          {activeView === 'weekly' && (
            <WeeklyView
              habits={habits}
              categories={categories}
              logLookup={logLookup}
              onToggleBoolean={(habit, date) => {
                toggleBooleanHabitLog(habit, date);
              }}
              onSetNumeric={(habit, date, value) => {
                setNumericHabitLog(habit, date, value);
              }}
            />
          )}

          {activeView === 'monthly' && (
            <MonthlyView
              habits={habits}
              categories={categories}
              logLookup={logLookup}
            />
          )}

          {activeView === 'habits' && (
            <HabitsView
              habits={habits}
              categories={categories}
              onCreateHabit={openCreateHabit}
              onEditHabit={openEditHabit}
              onArchiveToggle={(habit) => {
                setHabitArchived(habit.id, !habit.archived);
              }}
              onDeleteHabit={(habit) => {
                softDeleteHabit(habit.id);
              }}
              onManageCategories={() => setCategoryModalOpen(true)}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView onManageCategories={() => setCategoryModalOpen(true)} />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <BottomNav activeView={activeView} onNavigate={setActiveView} />

      {/* Modals */}
      <HabitFormModal
        open={habitModalOpen}
        onClose={() => setHabitModalOpen(false)}
        categories={categories}
        initialHabit={editingHabit}
        onSave={handleSaveHabit}
      />

      <CategoryManagerModal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        categories={categories}
      />
    </div>
  );
}

export default App;
