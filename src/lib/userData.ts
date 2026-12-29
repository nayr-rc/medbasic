import { useCallback, useEffect, useRef } from 'react';
import type { Question, Subject } from '../types';
import { mergeBuiltInQuestions } from '../data/questions';
import { mergeDefaultSubjects } from '../data/subjects';
import {
  clearLegacyData,
  IMPORTABLE_KEYS,
  isValidPersisted,
  LEGACY_MIGRATION_OWNER_KEY,
  readStoredValue,
  saveStorage,
  useLocalStorageState,
} from './storage';
import { supabase } from './supabase';
import { canonicalJson, itemIdentity, mergeLists } from './syncMerge';

export type UserDataKey = Exclude<(typeof IMPORTABLE_KEYS)[number], 'theme'>;
export type SyncState = 'saved' | 'syncing' | 'error';
export type SyncStateListener = (key: UserDataKey, state: SyncState, error?: string) => void;

const USER_DATA_KEYS = IMPORTABLE_KEYS.filter(
  (key): key is UserDataKey => key !== 'theme'
);
const SYNC_STATE_PREFIX = 'medbasic_hub_sync_v1_';
const SYNC_BASE_PREFIX = 'medbasic_hub_sync_base_v1_';
const MAX_WRITE_ATTEMPTS = 5;

interface UserDataRow {
  key: string;
  value: unknown;
}

const queuedWrites = new Map<string, Promise<unknown>>();

function itemIdentities(key: UserDataKey, item: unknown): string[] {
  if (key === 'subjects' && typeof item === 'object' && item !== null) {
    const subject = item as { id?: unknown; name?: unknown };
    return [
      ...(typeof subject.id === 'string' ? [`id:${subject.id}`] : []),
      ...(typeof subject.name === 'string'
        ? [`name:${subject.name.trim().toLocaleLowerCase('pt-BR')}`]
        : []),
    ];
  }
  return [itemIdentity(key, item)];
}

function mergeLegacyArray(key: UserDataKey, remote: unknown[], legacy: unknown[]): unknown[] {
  const merged = [...remote];
  const identities = new Set(remote.flatMap((item) => itemIdentities(key, item)));
  for (const item of legacy) {
    const itemKeys = itemIdentities(key, item);
    if (itemKeys.some((identity) => identities.has(identity))) continue;
    itemKeys.forEach((identity) => identities.add(identity));
    merged.push(item);
  }
  return merged;
}

function syncStateKey(userId: string, key: UserDataKey): string {
  return `${SYNC_STATE_PREFIX}${userId}_${key}`;
}

function syncBaseKey(userId: string, key: UserDataKey): string {
  return `${SYNC_BASE_PREFIX}${userId}_${key}`;
}

/** Last cloud version this device was reconciled with; undefined when unknown. */
function readSyncBase(userId: string, key: UserDataKey): unknown[] | undefined {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(syncBaseKey(userId, key)) ?? 'null');
    return Array.isArray(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function saveSyncBase(userId: string, key: UserDataKey, value: unknown[]): void {
  try {
    localStorage.setItem(syncBaseKey(userId, key), JSON.stringify(value));
  } catch {
    // An outdated base could look like a deletion. Without a base the merge keeps everything.
    localStorage.removeItem(syncBaseKey(userId, key));
  }
}

function clearDirtyMarkerIfCurrent(userId: string, key: UserDataKey, value: unknown): void {
  const markerKey = syncStateKey(userId, key);
  const marker = localStorage.getItem(markerKey);
  if (marker === canonicalJson(toCloudValue(key, value))) localStorage.removeItem(markerKey);
}

function normalizeUserData(key: UserDataKey, value: unknown): unknown {
  if (key === 'questions') {
    return mergeBuiltInQuestions(value as Question[]);
  }
  if (key === 'subjects') {
    return mergeDefaultSubjects(value as Subject[]);
  }
  return value;
}

function toCloudValue(key: UserDataKey, value: unknown): unknown[] {
  if (!Array.isArray(value)) return [];
  if (key !== 'questions') return value;
  return value.filter(
    (question): question is Question =>
      typeof question === 'object' &&
      question !== null &&
      'id' in question &&
      typeof question.id === 'string' &&
      question.id.startsWith('q-user-')
  );
}

interface CloudVersion {
  value: unknown[];
  updatedAt: string;
}

/**
 * Merge the local list into the current cloud version and save it.
 * The update only applies if the row is still the one that was read; otherwise another device
 * wrote in between and the merge is redone on top of the newer version.
 */
async function mergeIntoCloud(
  userId: string,
  key: UserDataKey,
  local: unknown[],
  base: unknown[] | undefined
): Promise<CloudVersion> {
  const client = supabase;
  if (!client) throw new Error('O Supabase não está configurado.');

  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
    const { data: row, error: readError } = await client
      .from('user_data')
      .select('value,updated_at')
      .eq('user_id', userId)
      .eq('key', key)
      .maybeSingle();
    if (readError) throw readError;

    if (!row) {
      const { data: created, error } = await client
        .from('user_data')
        .insert({ user_id: userId, key, value: local })
        .select('updated_at')
        .single();
      if (!error) return { value: local, updatedAt: created.updated_at as string };
      if (error.code === '23505') continue; // Another device created the row first.
      throw error;
    }

    const remote: unknown = row.value;
    if (!Array.isArray(remote) || !isValidPersisted(key, remote)) {
      throw new Error(`Os dados de "${key}" na conta estão inválidos; nenhum dado local foi alterado.`);
    }
    const merged = mergeLists(key, base, local, remote);
    if (canonicalJson(merged) === canonicalJson(remote)) {
      return { value: remote, updatedAt: row.updated_at as string };
    }
    if (!isValidPersisted(key, merged)) {
      throw new Error(`Não foi possível combinar as alterações de "${key}" com as da conta.`);
    }

    const { data: updated, error } = await client
      .from('user_data')
      .update({ value: merged })
      .eq('user_id', userId)
      .eq('key', key)
      .eq('updated_at', row.updated_at)
      .select('updated_at');
    if (error) throw error;
    if (updated.length > 0) return { value: merged, updatedAt: updated[0].updated_at as string };
  }
  throw new Error('Outro dispositivo está salvando ao mesmo tempo. Tente novamente em instantes.');
}

/** Run writes of the same list one at a time; each one reads the latest local state when it starts. */
async function enqueueWrite<T>(userId: string, key: UserDataKey, write: () => Promise<T>): Promise<T> {
  const queueKey = `${userId}:${key}`;
  const previousWrite = queuedWrites.get(queueKey) ?? Promise.resolve();
  const nextWrite = previousWrite.catch(() => undefined).then(write);
  queuedWrites.set(queueKey, nextWrite);
  try {
    return await nextWrite;
  } finally {
    if (queuedWrites.get(queueKey) === nextWrite) queuedWrites.delete(queueKey);
  }
}

export async function initializeUserData(
  userId: string,
  defaults: Record<UserDataKey, unknown>
): Promise<void> {
  if (!supabase) throw new Error('O Supabase não está configurado.');

  const { data, error } = await supabase
    .from('user_data')
    .select('key,value')
    .eq('user_id', userId);
  if (error) throw error;

  const remoteValues = new Map(
    ((data ?? []) as UserDataRow[])
      .filter((row) => USER_DATA_KEYS.includes(row.key as UserDataKey))
      .map((row) => [row.key, row.value])
  );

  const previousOwner = localStorage.getItem(LEGACY_MIGRATION_OWNER_KEY);
  const canMigrateLegacyData = previousOwner === null || previousOwner === userId;
  if (previousOwner === null) {
    localStorage.setItem(LEGACY_MIGRATION_OWNER_KEY, userId);
  }

  for (const key of USER_DATA_KEYS) {
    const remoteValue = remoteValues.get(key);
    const legacyValue = canMigrateLegacyData ? readStoredValue(key) : undefined;
    if (legacyValue !== undefined && !isValidPersisted(key, legacyValue)) {
      throw new Error(
        `Os dados locais de "${key}" não passaram na validação. Exporte um backup antes de continuar.`
      );
    }
    const dirtyMarker = localStorage.getItem(syncStateKey(userId, key));
    let dirtyValue = dirtyMarker === null ? undefined : readStoredValue(key, userId);
    if (dirtyValue !== undefined) {
      if (!isValidPersisted(key, dirtyValue)) {
        throw new Error(
          `As alterações locais pendentes em "${key}" não passaram na validação. Baixe uma cópia antes de continuar.`
        );
      }
      if (legacyValue !== undefined && Array.isArray(dirtyValue) && Array.isArray(legacyValue)) {
        dirtyValue = mergeLegacyArray(key, dirtyValue, legacyValue);
      }
    }
    const saveToCloud = async (local: unknown, base: unknown[] | undefined) =>
      (await enqueueWrite(userId, key, () => mergeIntoCloud(userId, key, toCloudValue(key, local), base)))
        .value;
    let value: unknown;

    if (remoteValue !== undefined && !isValidPersisted(key, remoteValue)) {
      throw new Error(`Os dados de "${key}" na conta estão inválidos; nenhum dado local foi alterado.`);
    }

    if (dirtyValue !== undefined) {
      value = await saveToCloud(dirtyValue, readSyncBase(userId, key));
    } else if (remoteValue !== undefined) {
      value =
        legacyValue !== undefined && Array.isArray(remoteValue) && Array.isArray(legacyValue)
          ? mergeLegacyArray(key, remoteValue, legacyValue)
          : remoteValue;
      if (legacyValue !== undefined) value = await saveToCloud(value, toCloudValue(key, remoteValue));
    } else {
      value = await saveToCloud(legacyValue ?? defaults[key], undefined);
    }

    // The base is what the cloud has. Subjects added by normalization count as local additions,
    // otherwise the next merge would read them as deleted in the cloud.
    const cloudValue = toCloudValue(key, value);
    value = normalizeUserData(key, value);
    if (!saveStorage(key, value, userId)) {
      throw new Error(`Não foi possível salvar a cópia local de "${key}". Verifique o espaço do navegador.`);
    }
    saveSyncBase(userId, key, cloudValue);
    localStorage.removeItem(syncStateKey(userId, key));
  }

  if (canMigrateLegacyData) clearLegacyData();
}

export function useSyncedUserStorageState<T>(
  key: UserDataKey,
  fallback: T,
  userId: string | null,
  onSyncState: SyncStateListener
) {
  const [state, setState] = useLocalStorageState(key, fallback, userId ?? undefined);
  const fallbackRef = useRef(fallback);
  const stateRef = useRef(state);
  // Cloud version the current state descends from. Kept per tab, so each tab merges from its own point.
  const baseRef = useRef<unknown[] | undefined>(undefined);
  const baseLoaded = useRef(false);
  const lastUpdatedAt = useRef<string | null>(null);

  useEffect(() => {
    fallbackRef.current = fallback;
  }, [fallback]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!userId || baseLoaded.current) return;
    baseLoaded.current = true;
    baseRef.current = readSyncBase(userId, key);
  }, [key, userId]);

  /** Adopt a newer cloud version while keeping whatever changed locally since `ancestor`. */
  const adoptCloudVersion = useCallback(
    (ancestor: unknown[] | undefined, cloud: CloudVersion) => {
      if (!userId) return;
      const rebase = (current: T): T => {
        const local = toCloudValue(key, current);
        const next = mergeLists(key, ancestor, local, cloud.value);
        return canonicalJson(next) === canonicalJson(local)
          ? current
          : (normalizeUserData(key, next) as T);
      };
      const next = rebase(stateRef.current);
      const changed = next !== stateRef.current;
      stateRef.current = next;
      baseRef.current = cloud.value;
      lastUpdatedAt.current = cloud.updatedAt;
      // The cache and its base must move together: a reload merges one against the other.
      if (saveStorage(key, next, userId)) saveSyncBase(userId, key, cloud.value);
      if (changed) setState(rebase);
    },
    [key, setState, userId]
  );

  const syncNow = useCallback(() => {
    if (!userId) return;
    onSyncState(key, 'syncing');
    void enqueueWrite(userId, key, async () => {
      const sent = stateRef.current;
      const sentCloud = toCloudValue(key, sent);
      const cloud = await mergeIntoCloud(userId, key, sentCloud, baseRef.current);
      clearDirtyMarkerIfCurrent(userId, key, sent);
      adoptCloudVersion(sentCloud, cloud);
      // Edited (or undone) while the request was in flight: schedule another round.
      if (canonicalJson(toCloudValue(key, stateRef.current)) !== canonicalJson(cloud.value)) {
        setState((current) => (Array.isArray(current) ? ([...current] as T) : current));
      }
    })
      .then(() => onSyncState(key, 'saved'))
      .catch((error: unknown) => {
        onSyncState(
          key,
          'error',
          error instanceof Error ? error.message : 'Falha desconhecida ao sincronizar.'
        );
      });
  }, [adoptCloudVersion, key, onSyncState, setState, userId]);

  useEffect(() => {
    if (!userId) return;
    const version = canonicalJson(toCloudValue(key, state));
    if (baseRef.current !== undefined && version === canonicalJson(baseRef.current)) return;

    try {
      localStorage.setItem(syncStateKey(userId, key), version);
    } catch (error) {
      onSyncState(
        key,
        'error',
        error instanceof Error ? error.message : 'Não foi possível guardar alterações pendentes.'
      );
    }

    const timeoutId = window.setTimeout(syncNow, 700);
    const retryWhenOnline = () => {
      window.clearTimeout(timeoutId);
      syncNow();
    };
    window.addEventListener('online', retryWhenOnline);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('online', retryWhenOnline);
    };
  }, [key, onSyncState, state, syncNow, userId]);

  useEffect(() => {
    const client = supabase;
    if (!userId || !client) return;
    let active = true;
    let subscribedBefore = false;
    const isDirty = () => localStorage.getItem(syncStateKey(userId, key)) !== null;
    const channel = client
      .channel(`user-data-${userId}-${key}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_data',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (!active) return;
          const isDelete = payload.eventType === 'DELETE';
          const row = (isDelete ? payload.old : payload.new) as {
            key?: unknown;
            value?: unknown;
            updated_at?: unknown;
          };
          if (row.key !== key) return;

          const incoming = isDelete ? fallbackRef.current : row.value;
          if (!isValidPersisted(key, incoming)) {
            onSyncState(key, 'error', `Os dados remotos de "${key}" são inválidos.`);
            return;
          }
          if (isDirty()) {
            syncNow();
            return;
          }

          const updatedAt = typeof row.updated_at === 'string' ? row.updated_at : '';
          const isOlder =
            lastUpdatedAt.current !== null &&
            Date.parse(updatedAt) < Date.parse(lastUpdatedAt.current);
          if (isOlder && !isDelete) return; // Late event for a version already merged here.

          adoptCloudVersion(baseRef.current, { value: toCloudValue(key, incoming), updatedAt });
          onSyncState(key, 'saved');
        }
      )
      .subscribe((status, error) => {
        if (!active) return;
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onSyncState(
            key,
            'error',
            error?.message ?? 'A sincronização em tempo real foi desconectada.'
          );
        } else if (status === 'SUBSCRIBED') {
          // After a reconnection, changes made meanwhile were not delivered: fetch and merge them.
          if (subscribedBefore || isDirty()) syncNow();
          else onSyncState(key, 'saved');
          subscribedBefore = true;
        }
      });

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [adoptCloudVersion, key, onSyncState, syncNow, userId]);

  return [state, setState] as const;
}

export async function syncUserBackup(
  userId: string,
  data: Record<string, unknown>
): Promise<void> {
  const updates = USER_DATA_KEYS.filter((key) => Object.hasOwn(data, key)).map((key) => {
    if (!isValidPersisted(key, data[key])) {
      throw new Error(`Os dados de "${key}" não passaram na validação.`);
    }
    return [key, toCloudValue(key, data[key])] as const;
  });

  if (updates.length === 0) throw new Error('O backup não contém dados sincronizáveis.');
  const client = supabase;
  if (!client) throw new Error('O Supabase não está configurado.');

  const payload = Object.fromEntries(updates);
  const { error } = await client.rpc('replace_my_user_data', { payload });
  if (error) throw error;
  USER_DATA_KEYS.forEach((key) => localStorage.removeItem(syncStateKey(userId, key)));
}
