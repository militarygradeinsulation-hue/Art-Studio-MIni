import { GeneratedImage } from '../types';

const DB_NAME = 'aetheris_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'gallery';
const LEGACY_STORAGE_KEY = 'stylizer_history';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB.'));
    request.onblocked = () => reject(new Error('IndexedDB connection was blocked.'));
  });
}

function safeReadLegacyStorage(): GeneratedImage[] {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('Failed to read legacy history from localStorage:', e);
    return [];
  }
}

function safeClearLegacyStorage(): void {
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch (e) {
    console.warn('Failed to clear legacy history from localStorage:', e);
  }
}

function safeWriteLegacyFallback(images: GeneratedImage[]): boolean {
  // Trim oldest entries until the payload fits within localStorage quota
  let candidate = [...images];
  while (candidate.length >= 0) {
    try {
      window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(candidate));
      return true;
    } catch (e) {
      if (candidate.length === 0) {
        console.warn('Unable to save history to localStorage (quota exceeded):', e);
        return false;
      }
      candidate = candidate.slice(0, candidate.length - 1);
    }
  }
  return false;
}

function getAllFromStore(db: IDBDatabase): Promise<GeneratedImage[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const items = (request.result as GeneratedImage[]) || [];
      items.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      resolve(items);
    };
    request.onerror = () => reject(request.error || new Error('Failed to read gallery items.'));
  });
}

function putItemsInStore(db: IDBDatabase, items: GeneratedImage[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    for (const item of items) {
      if (item && item.id) {
        store.put(item);
      }
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save gallery items.'));
    tx.onabort = () => reject(tx.error || new Error('Gallery save transaction was aborted.'));
  });
}

function deleteItemFromStore(db: IDBDatabase, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to delete gallery item.'));
    tx.onabort = () => reject(tx.error || new Error('Gallery delete transaction was aborted.'));
  });
}

/**
 * Loads gallery history from IndexedDB, automatically migrating and clearing
 * any legacy localStorage entry so origin quota is freed up.
 */
export async function loadGalleryHistory(): Promise<GeneratedImage[]> {
  const legacyItems = safeReadLegacyStorage();

  try {
    const db = await openDatabase();
    try {
      if (legacyItems.length > 0) {
        await putItemsInStore(db, legacyItems);
        safeClearLegacyStorage();
      }
      return await getAllFromStore(db);
    } finally {
      db.close();
    }
  } catch (e) {
    console.warn('IndexedDB unavailable, falling back to localStorage history:', e);
    return legacyItems;
  }
}

/**
 * Persists a single generated image to IndexedDB (with safe localStorage fallback).
 * Returns false if persistence failed due to quota or unavailable storage.
 */
export async function saveGalleryItem(
  item: GeneratedImage,
  allImagesFallback: GeneratedImage[]
): Promise<boolean> {
  try {
    const db = await openDatabase();
    try {
      await putItemsInStore(db, [item]);
      safeClearLegacyStorage();
      return true;
    } finally {
      db.close();
    }
  } catch (e) {
    console.warn('Failed to save image to IndexedDB, falling back to localStorage:', e);
    return safeWriteLegacyFallback(allImagesFallback);
  }
}

/**
 * Deletes a single generated image from IndexedDB (with safe localStorage fallback).
 */
export async function deleteGalleryItem(
  id: string,
  remainingImagesFallback: GeneratedImage[]
): Promise<void> {
  try {
    const db = await openDatabase();
    try {
      await deleteItemFromStore(db, id);
      return;
    } finally {
      db.close();
    }
  } catch (e) {
    console.warn('Failed to delete image from IndexedDB, falling back to localStorage:', e);
    safeWriteLegacyFallback(remainingImagesFallback);
  }
}
