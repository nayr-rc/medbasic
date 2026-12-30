import type { Flashcard } from '../types';
import { supabase } from './supabase';

const DB_NAME = 'medbasic_hub_media_v1';
const STORE_NAME = 'media';
export const MEDIA_BUCKET = 'flashcard-media';
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB

export const ACCEPTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export interface StoredMediaRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface SavedMediaInfo {
  mediaId: string;
  mimeType: string;
  size: number;
}

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('O navegador não oferece IndexedDB para salvar imagens localmente.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Não foi possível abrir o armazenamento local de imagens.'));
  });
}

async function putLocalMedia(record: StoredMediaRecord): Promise<void> {
  const db = await openMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Não foi possível salvar a imagem no navegador.'));
    });
  } finally {
    db.close();
  }
}

async function getLocalMedia(mediaId: string): Promise<StoredMediaRecord | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await openMediaDb();
  try {
    return await new Promise<StoredMediaRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(mediaId);
      req.onsuccess = () => resolve((req.result as StoredMediaRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Erro ao ler imagem local.'));
    });
  } finally {
    db.close();
  }
}

async function deleteLocalMedia(mediaId: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(mediaId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Erro ao remover imagem local.'));
    });
  } finally {
    db.close();
  }
}

export function newMediaId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `media-${crypto.randomUUID()}`;
  }
  return `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function storageObjectPath(userId: string, mediaId: string): string {
  return `${userId}/${mediaId}`;
}

export function validateImageFile(file: Blob): string | null {
  if (file.size === 0) return 'O arquivo de imagem está vazio.';
  if (file.size > MAX_MEDIA_BYTES) {
    return 'A imagem ultrapassa o limite de 5 MB. Reduza ou comprima antes de enviar.';
  }
  if (file.type && !ACCEPTED_IMAGE_TYPES.has(file.type)) {
    return 'Formato não suportado. Use JPG, PNG, WebP ou GIF.';
  }
  return null;
}

async function uploadMediaToCloud(userId: string, mediaId: string, blob: Blob): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(storageObjectPath(userId, mediaId), blob, {
      contentType: blob.type || 'image/webp',
      upsert: true,
    });
  if (error) throw error;
}

async function downloadMediaFromCloud(userId: string, mediaId: string): Promise<Blob | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .download(storageObjectPath(userId, mediaId));
  if (error || !data) return null;
  return data;
}

/**
 * Salva a imagem no IndexedDB local e, quando há conta conectada, envia para o Supabase Storage.
 * Se o envio para a nuvem falhar (ex.: offline), a imagem continua salva localmente.
 */
export async function saveMediaFile(
  file: Blob,
  options?: { id?: string; userId?: string | null }
): Promise<SavedMediaInfo> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);

  const mediaId = options?.id ?? newMediaId();
  const mimeType = file.type || 'image/png';
  await putLocalMedia({
    id: mediaId,
    blob: file,
    mimeType,
    size: file.size,
    createdAt: new Date().toISOString(),
  });

  if (options?.userId && supabase) {
    try {
      await uploadMediaToCloud(options.userId, mediaId, file);
    } catch {
      // Offline ou bucket ainda não criado: mantém a cópia local e tenta sincronizar depois.
    }
  }

  return { mediaId, mimeType, size: file.size };
}

/**
 * Carrega o Blob de uma mídia: busca primeiro no IndexedDB e, se não existir localmente
 * e houver conta conectada, baixa do Supabase Storage e guarda em cache no IndexedDB.
 */
export async function loadMediaBlob(
  mediaId: string,
  userId?: string | null
): Promise<Blob | null> {
  const local = await getLocalMedia(mediaId);
  if (local) {
    if (userId && supabase) {
      // Garante sincronia caso tenha sido criada offline.
      void uploadMediaToCloud(userId, mediaId, local.blob).catch(() => undefined);
    }
    return local.blob;
  }
  if (!userId || !supabase) return null;

  const remote = await downloadMediaFromCloud(userId, mediaId);
  if (!remote) return null;
  await putLocalMedia({
    id: mediaId,
    blob: remote,
    mimeType: remote.type || 'image/png',
    size: remote.size,
    createdAt: new Date().toISOString(),
  }).catch(() => undefined);
  return remote;
}

export async function deleteMedia(mediaId: string, userId?: string | null): Promise<void> {
  await deleteLocalMedia(mediaId).catch(() => undefined);
  if (userId && supabase) {
    await supabase.storage
      .from(MEDIA_BUCKET)
      .remove([storageObjectPath(userId, mediaId)])
      .catch(() => undefined);
  }
}

export function collectUsedMediaIds(cards: Flashcard[]): Set<string> {
  const ids = new Set<string>();
  for (const card of cards) {
    if (card.image?.mediaId) ids.add(card.image.mediaId);
    if (card.occlusion?.mediaId) ids.add(card.occlusion.mediaId);
  }
  return ids;
}
