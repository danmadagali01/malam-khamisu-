const DB_NAME = 'malam-khamisu-juzu-amma-offline';
const DB_VERSION = 1;
const STORE_NAME = 'audio-blobs';

export interface OfflineAudioRecord {
  surahNumber: number;
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
  source: 'uploaded' | 'placeholder';
  downloadedAt: string;
  fileName: string;
}

export interface OfflineAudioSummary {
  surahNumber: number;
  mimeType: string;
  sizeBytes: number;
  source: 'uploaded' | 'placeholder';
  downloadedAt: string;
  fileName: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'surahNumber' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open offline storage'));
  });
}

export async function saveOfflineAudio(record: OfflineAudioRecord): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to store offline audio'));
    };
  });
}

export async function getOfflineAudio(surahNumber: number): Promise<OfflineAudioRecord | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(surahNumber);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as OfflineAudioRecord) || null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function deleteOfflineAudio(surahNumber: number): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(surahNumber);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to remove offline audio'));
    };
  });
}

export async function clearAllOfflineAudio(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to clear offline audio'));
    };
  });
}

export async function listOfflineSummaries(): Promise<OfflineAudioSummary[]> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        const records = (req.result as OfflineAudioRecord[]) || [];
        resolve(
          records.map(({ surahNumber, mimeType, sizeBytes, source, downloadedAt, fileName }) => ({
            surahNumber,
            mimeType,
            sizeBytes,
            source,
            downloadedAt,
            fileName,
          }))
        );
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return [];
  }
}
