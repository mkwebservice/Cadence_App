import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { db } from '../db/database';
import { Category, Habit, HabitLog, SyncConfig } from '../types/habit';

const SYNC_CONFIG_STORAGE_KEY = 'cadence_sync_config_v1';

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function loadSyncConfig(): SyncConfig {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SyncConfig>;
      return {
        supabaseUrl: parsed.supabaseUrl || envUrl,
        supabaseAnonKey: parsed.supabaseAnonKey || envKey,
        lastSyncedAt: parsed.lastSyncedAt || null,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    supabaseUrl: envUrl,
    supabaseAnonKey: envKey,
    lastSyncedAt: null,
  };
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(SYNC_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function clearSyncConfig(): void {
  cachedClient = null;
  cachedKey = '';
  try {
    localStorage.removeItem(SYNC_CONFIG_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getSupabaseClient(config: SyncConfig): SupabaseClient | null {
  const url = config.supabaseUrl.trim();
  const key = config.supabaseAnonKey.trim();
  if (!url || !key) return null;

  const signature = `${url}|${key}`;
  if (cachedClient && cachedKey === signature) {
    return cachedClient;
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  cachedKey = signature;
  return cachedClient;
}

export async function getCurrentSyncUser(config: SyncConfig): Promise<User | null> {
  const client = getSupabaseClient(config);
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data.user ?? null;
}

export async function signInWithEmail(
  config: SyncConfig,
  email: string,
  password: string
): Promise<User> {
  const client = getSupabaseClient(config);
  if (!client) throw new Error('Supabase URL and Anon Key are required.');
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error(error?.message || 'Sign in failed.');
  return data.user;
}

export async function signUpWithEmail(
  config: SyncConfig,
  email: string,
  password: string
): Promise<User | null> {
  const client = getSupabaseClient(config);
  if (!client) throw new Error('Supabase URL and Anon Key are required.');
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  return data.user;
}

export async function signOutSync(config: SyncConfig): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  await client.auth.signOut();
}

function mergeByUpdatedAt<T extends { id: string; updatedAt: string }>(
  localItems: T[],
  remoteItems: T[]
): { merged: T[]; toPush: T[] } {
  const localMap = new Map(localItems.map((i) => [i.id, i]));
  const remoteMap = new Map(remoteItems.map((i) => [i.id, i]));
  const allIds = new Set([...localMap.keys(), ...remoteMap.keys()]);

  const merged: T[] = [];
  const toPush: T[] = [];

  for (const id of allIds) {
    const loc = localMap.get(id);
    const rem = remoteMap.get(id);
    if (loc && !rem) {
      merged.push(loc);
      toPush.push(loc);
    } else if (!loc && rem) {
      merged.push(rem);
    } else if (loc && rem) {
      if (loc.updatedAt > rem.updatedAt) {
        merged.push(loc);
        toPush.push(loc);
      } else {
        merged.push(rem);
      }
    }
  }

  return { merged, toPush };
}

/**
 * Bidirectional last-write-wins sync between local IndexedDB and Supabase Postgres.
 */
export async function syncWithSupabase(config: SyncConfig): Promise<{ syncedAt: string }> {
  const client = getSupabaseClient(config);
  if (!client) throw new Error('Supabase is not configured.');

  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData.user) {
    throw new Error('Please sign in before syncing.');
  }
  const userId = userData.user.id;

  // 1. Fetch remote records
  const [remCatRes, remHabRes, remLogRes] = await Promise.all([
    client.from('categories').select('id, payload, updated_at').eq('user_id', userId),
    client.from('habits').select('id, payload, updated_at').eq('user_id', userId),
    client.from('habit_logs').select('id, payload, updated_at').eq('user_id', userId),
  ]);

  if (remCatRes.error) throw new Error(`Categories sync error: ${remCatRes.error.message}`);
  if (remHabRes.error) throw new Error(`Habits sync error: ${remHabRes.error.message}`);
  if (remLogRes.error) throw new Error(`Logs sync error: ${remLogRes.error.message}`);

  const remoteCategories = (remCatRes.data || []).map((r) => r.payload as Category);
  const remoteHabits = (remHabRes.data || []).map((r) => r.payload as Habit);
  const remoteLogs = (remLogRes.data || []).map((r) => r.payload as HabitLog);

  // 2. Fetch local records
  const [localCategories, localHabits, localLogs] = await Promise.all([
    db.categories.toArray(),
    db.habits.toArray(),
    db.logs.toArray(),
  ]);

  // 3. Merge by updatedAt (last-write-wins)
  const catMerge = mergeByUpdatedAt(localCategories, remoteCategories);
  const habMerge = mergeByUpdatedAt(localHabits, remoteHabits);
  const logMerge = mergeByUpdatedAt(localLogs, remoteLogs);

  // 4. Push newer local records to Supabase
  if (catMerge.toPush.length > 0) {
    const { error } = await client.from('categories').upsert(
      catMerge.toPush.map((item) => ({
        id: item.id,
        user_id: userId,
        payload: item,
        updated_at: item.updatedAt,
      })),
      { onConflict: 'user_id,id' }
    );
    if (error) throw new Error(error.message);
  }

  if (habMerge.toPush.length > 0) {
    const { error } = await client.from('habits').upsert(
      habMerge.toPush.map((item) => ({
        id: item.id,
        user_id: userId,
        payload: item,
        updated_at: item.updatedAt,
      })),
      { onConflict: 'user_id,id' }
    );
    if (error) throw new Error(error.message);
  }

  if (logMerge.toPush.length > 0) {
    const { error } = await client.from('habit_logs').upsert(
      logMerge.toPush.map((item) => ({
        id: item.id,
        user_id: userId,
        payload: item,
        updated_at: item.updatedAt,
      })),
      { onConflict: 'user_id,id' }
    );
    if (error) throw new Error(error.message);
  }

  // 5. Write merged state back into IndexedDB
  await db.transaction('rw', db.categories, db.habits, db.logs, async () => {
    if (catMerge.merged.length > 0) await db.categories.bulkPut(catMerge.merged);
    if (habMerge.merged.length > 0) await db.habits.bulkPut(habMerge.merged);
    if (logMerge.merged.length > 0) await db.logs.bulkPut(logMerge.merged);
  });

  const syncedAt = new Date().toISOString();
  saveSyncConfig({ ...config, lastSyncedAt: syncedAt });
  return { syncedAt };
}
