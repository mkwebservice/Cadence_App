import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  FolderCog,
  Globe,
  Monitor,
  Moon,
  RefreshCw,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { SyncConfig, SyncStatus, ThemeMode } from '../../types/habit';
import { useI18n } from '../../i18n/I18nContext';
import { useTheme } from '../../theme/ThemeContext';
import { exportDatabaseToJson, importBackupToDatabase } from '../../db/backup';
import { clearDemoData, loadDemoData } from '../../db/seed';
import {
  clearSyncConfig,
  getCurrentSyncUser,
  loadSyncConfig,
  saveSyncConfig,
  signInWithEmail,
  signOutSync,
  signUpWithEmail,
  syncWithSupabase,
} from '../../sync/supabaseSync';
import { getTodayKey } from '../../domain/dates';

interface SettingsViewProps {
  onManageCategories: () => void;
}

export function SettingsView({ onManageCategories }: SettingsViewProps) {
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Optional Supabase Sync state
  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => loadSyncConfig());
  const [urlDraft, setUrlDraft] = useState(syncConfig.supabaseUrl);
  const [keyDraft, setKeyDraft] = useState(syncConfig.supabaseAnonKey);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    syncConfig.supabaseUrl && syncConfig.supabaseAnonKey ? 'idle' : 'local_only'
  );
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    let active = true;
    if (syncConfig.supabaseUrl && syncConfig.supabaseAnonKey) {
      getCurrentSyncUser(syncConfig)
        .then((u) => {
          if (active) setUserEmail(u?.email ?? null);
        })
        .catch(() => {
          if (active) setUserEmail(null);
        });
    } else {
      setUserEmail(null);
      setSyncStatus('local_only');
    }
    return () => {
      active = false;
    };
  }, [syncConfig]);

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const handleExport = async () => {
    const json = await exportDatabaseToJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupToDatabase(text, 'merge');
      flash('ok', t.settings.importModeMerge);
    } catch (err) {
      flash('err', `${t.settings.importError}: ${(err as Error).message}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleClearDemo = async () => {
    await clearDemoData();
    flash('ok', t.settings.demoCleared);
  };

  const handleLoadDemo = async () => {
    await loadDemoData();
    flash('ok', t.settings.demoLoaded);
  };

  const handleSaveSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    const next: SyncConfig = {
      supabaseUrl: urlDraft.trim(),
      supabaseAnonKey: keyDraft.trim(),
      lastSyncedAt: syncConfig.lastSyncedAt,
    };
    saveSyncConfig(next);
    setSyncConfig(next);
    setSyncError('');
    setSyncStatus(next.supabaseUrl && next.supabaseAnonKey ? 'idle' : 'local_only');
  };

  const handleDisconnectSupabase = async () => {
    await signOutSync(syncConfig);
    clearSyncConfig();
    setUrlDraft('');
    setKeyDraft('');
    setUserEmail(null);
    setSyncConfig({ supabaseUrl: '', supabaseAnonKey: '', lastSyncedAt: null });
    setSyncStatus('local_only');
  };

  const handleAuth = async (mode: 'signin' | 'signup') => {
    setSyncError('');
    try {
      if (mode === 'signin') {
        const u = await signInWithEmail(syncConfig, email.trim(), password);
        setUserEmail(u.email ?? email.trim());
      } else {
        const u = await signUpWithEmail(syncConfig, email.trim(), password);
        setUserEmail(u?.email ?? email.trim());
      }
      setPassword('');
    } catch (err) {
      setSyncError((err as Error).message);
    }
  };

  const handleSyncNow = async () => {
    setSyncError('');
    setSyncStatus('syncing');
    try {
      const { syncedAt } = await syncWithSupabase(syncConfig);
      setSyncConfig((prev) => ({ ...prev, lastSyncedAt: syncedAt }));
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError((err as Error).message);
    }
  };

  const isConfigured = Boolean(syncConfig.supabaseUrl && syncConfig.supabaseAnonKey);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.settings.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.settings.subtitle}</p>
      </div>

      {notice && (
        <div
          className={`px-4 py-3 rounded-2xl text-xs font-medium border ${
            notice.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Appearance & Language */}
      <section className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark space-y-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t.settings.appearanceTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Theme */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.settings.themeLabel}
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-subtle-light dark:bg-subtle-dark">
              {(
                [
                  ['light', t.settings.themeLight, Sun],
                  ['dark', t.settings.themeDark, Moon],
                  ['system', t.settings.themeSystem, Monitor],
                ] as Array<[ThemeMode, string, React.ComponentType<{ className?: string }>]>
              ).map(([mode, label, Icon]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    theme === mode
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.settings.languageLabel}
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-subtle-light dark:bg-subtle-dark">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  lang === 'en'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>English</span>
              </button>
              <button
                type="button"
                onClick={() => setLang('de')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  lang === 'de'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Deutsch</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories & Demo Data */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <section className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.settings.categoriesTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {t.settings.categoriesDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onManageCategories}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <FolderCog className="w-4 h-4" />
            <span>{t.actions.manageCategories}</span>
          </button>
        </section>

        <section className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.settings.demoTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              {t.settings.demoDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleClearDemo}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.actions.clearDemo}</span>
            </button>
            <button
              type="button"
              onClick={handleLoadDemo}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.actions.loadDemo}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Local JSON Backup */}
      <section className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.backupTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.settings.backupDesc}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{t.actions.exportJson}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>{t.actions.importJson}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>

      {/* Optional Supabase Cloud Sync */}
      <section className="rounded-2xl bg-surface-light dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-card dark:shadow-card-dark space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {isConfigured ? (
                <Cloud className="w-4 h-4 text-emerald-500" />
              ) : (
                <CloudOff className="w-4 h-4 text-slate-400" />
              )}
              <span>{t.settings.syncTitle}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.settings.syncDesc}</p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-subtle-light dark:bg-subtle-dark text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {syncStatus === 'syncing'
              ? t.settings.syncStatusSyncing
              : syncStatus === 'synced'
              ? t.settings.syncStatusSynced
              : syncStatus === 'error'
              ? t.settings.syncStatusError
              : t.settings.syncStatusLocal}
          </span>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-subtle-light/70 dark:bg-subtle-dark/60 px-3 py-2 rounded-xl">
          {t.settings.setupHint}
        </p>

        {syncError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {syncError}
          </div>
        )}

        <form onSubmit={handleSaveSupabase} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={t.settings.supabaseUrl}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder={t.settings.supabaseKey}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold"
            >
              {t.settings.saveConfig}
            </button>
            {isConfigured && (
              <button
                type="button"
                onClick={handleDisconnectSupabase}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                {t.settings.disconnect}
              </button>
            )}
          </div>
        </form>

        {isConfigured && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            {userEmail ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {t.settings.signedInAs}: <strong>{userEmail}</strong>
                  {syncConfig.lastSyncedAt && (
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {t.settings.lastSynced}: {new Date(syncConfig.lastSyncedAt).toLocaleString()}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncNow}
                    disabled={syncStatus === 'syncing'}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                    />
                    <span>{t.actions.syncNow}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutSync(syncConfig);
                      setUserEmail(null);
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    {t.actions.signOut}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.settings.email}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.settings.password}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAuth('signin')}
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-semibold"
                  >
                    {t.actions.signIn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAuth('signup')}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {t.actions.signUp}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* PWA Install Guidance */}
      <section className="rounded-2xl bg-subtle-light/70 dark:bg-subtle-dark/60 border border-slate-200/60 dark:border-slate-800/80 p-5 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
          <Smartphone className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.pwaTitle}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
            {t.settings.pwaDesc}
          </p>
        </div>
      </section>
    </div>
  );
}
