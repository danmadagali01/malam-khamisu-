import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  type AudioEntry,
  type CatalogueResponse,
  DEFAULT_RECITER_META,
  JUZU_AMMA_SURAHS,
  type ReciterMeta,
  type SurahCatalogueItem,
} from '../shared/juzuAmma.ts';

export const STORAGE_ROOT = path.resolve(process.cwd(), 'storage');
export const AUDIO_DIR = path.join(STORAGE_ROOT, 'audio');
export const CATALOGUE_FILE = path.join(STORAGE_ROOT, 'catalogue.json');

interface PersistedCatalogue {
  schemaVersion: string;
  updatedAt: string;
  reciter: ReciterMeta;
  entries: Record<string, AudioEntry>;
}

/**
 * Storage adapter contract so local-disk storage can later be swapped
 * for Cloudflare R2, AWS S3, or Firebase Cloud Storage without changing
 * API routes or Android client contracts.
 */
export interface AudioStorageAdapter {
  mode: 'local-disk' | 'object-storage';
  ensureReady(): void;
  getAudioFilePath(storedFileName: string): string | null;
  deleteAudioFile(storedFileName: string): void;
}

export const localDiskAdapter: AudioStorageAdapter = {
  mode: 'local-disk',
  ensureReady() {
    fs.mkdirSync(AUDIO_DIR, { recursive: true });
  },
  getAudioFilePath(storedFileName: string) {
    const safeName = path.basename(storedFileName);
    const fullPath = path.join(AUDIO_DIR, safeName);
    if (!fullPath.startsWith(AUDIO_DIR) || !fs.existsSync(fullPath)) {
      return null;
    }
    return fullPath;
  },
  deleteAudioFile(storedFileName: string) {
    const safeName = path.basename(storedFileName);
    const fullPath = path.join(AUDIO_DIR, safeName);
    if (fullPath.startsWith(AUDIO_DIR) && fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  },
};

function createPlaceholderEntry(surahNumber: number, defaultSeconds: number): AudioEntry {
  return {
    surahNumber,
    source: 'placeholder',
    originalFileName: null,
    storedFileName: null,
    mimeType: 'audio/wav',
    sizeBytes: 0,
    durationSeconds: defaultSeconds,
    uploadedAt: null,
    sha256: null,
    streamUrl: `/api/audio/${surahNumber}`,
    downloadUrl: `/api/audio/${surahNumber}/download`,
    notes: 'Placeholder preview tone. Upload Malam Khamisu MP4A / M4A recording to replace.',
  };
}

function createInitialPersistedCatalogue(): PersistedCatalogue {
  const entries: Record<string, AudioEntry> = {};
  for (const s of JUZU_AMMA_SURAHS) {
    entries[String(s.number)] = createPlaceholderEntry(s.number, s.defaultPlaceholderSeconds);
  }
  return {
    schemaVersion: '1.0.0',
    updatedAt: new Date().toISOString(),
    reciter: { ...DEFAULT_RECITER_META, storageBackend: localDiskAdapter.mode },
    entries,
  };
}

function readPersisted(): PersistedCatalogue {
  localDiskAdapter.ensureReady();
  if (!fs.existsSync(CATALOGUE_FILE)) {
    const initial = createInitialPersistedCatalogue();
    writePersisted(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(CATALOGUE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedCatalogue>;
    const base = createInitialPersistedCatalogue();
    const mergedEntries: Record<string, AudioEntry> = { ...base.entries };

    if (parsed.entries) {
      for (const s of JUZU_AMMA_SURAHS) {
        const key = String(s.number);
        const existing = parsed.entries[key];
        if (existing) {
          // Verify uploaded file still exists on disk
          if (existing.source === 'uploaded' && existing.storedFileName) {
            const exists = localDiskAdapter.getAudioFilePath(existing.storedFileName);
            mergedEntries[key] = exists
              ? {
                  ...existing,
                  streamUrl: `/api/audio/${s.number}`,
                  downloadUrl: `/api/audio/${s.number}/download`,
                }
              : createPlaceholderEntry(s.number, s.defaultPlaceholderSeconds);
          } else {
            mergedEntries[key] = createPlaceholderEntry(s.number, s.defaultPlaceholderSeconds);
          }
        }
      }
    }

    return {
      schemaVersion: '1.0.0',
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      reciter: { ...DEFAULT_RECITER_META, ...(parsed.reciter || {}) },
      entries: mergedEntries,
    };
  } catch {
    const fallback = createInitialPersistedCatalogue();
    writePersisted(fallback);
    return fallback;
  }
}

function writePersisted(data: PersistedCatalogue): void {
  localDiskAdapter.ensureReady();
  const tempPath = `${CATALOGUE_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, CATALOGUE_FILE);
}

export function getCatalogueResponse(): CatalogueResponse {
  const persisted = readPersisted();
  const surahs: SurahCatalogueItem[] = JUZU_AMMA_SURAHS.map((def) => ({
    ...def,
    audio:
      persisted.entries[String(def.number)] ||
      createPlaceholderEntry(def.number, def.defaultPlaceholderSeconds),
  }));

  const uploadedCount = surahs.filter((s) => s.audio.source === 'uploaded').length;
  const totalUploadedBytes = surahs.reduce(
    (sum, s) => sum + (s.audio.source === 'uploaded' ? s.audio.sizeBytes : 0),
    0
  );
  const totalDurationSeconds = surahs.reduce((sum, s) => sum + (s.audio.durationSeconds || 0), 0);

  return {
    schemaVersion: persisted.schemaVersion,
    updatedAt: persisted.updatedAt,
    reciter: persisted.reciter,
    stats: {
      totalSurahs: surahs.length,
      uploadedCount,
      placeholderCount: surahs.length - uploadedCount,
      totalUploadedBytes,
      totalDurationSeconds,
    },
    surahs,
  };
}

export function getSurahCatalogueItem(surahNumber: number): SurahCatalogueItem | null {
  const cat = getCatalogueResponse();
  return cat.surahs.find((s) => s.number === surahNumber) || null;
}

export async function computeFileSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

export async function assignUploadedAudio(params: {
  surahNumber: number;
  storedFileName: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number;
  notes?: string;
}): Promise<SurahCatalogueItem> {
  const def = JUZU_AMMA_SURAHS.find((s) => s.number === params.surahNumber);
  if (!def) {
    throw new Error(`Invalid Juz'u Amma Surah number: ${params.surahNumber}`);
  }

  const persisted = readPersisted();
  const key = String(params.surahNumber);
  const previous = persisted.entries[key];
  if (
    previous &&
    previous.source === 'uploaded' &&
    previous.storedFileName &&
    previous.storedFileName !== params.storedFileName
  ) {
    localDiskAdapter.deleteAudioFile(previous.storedFileName);
  }

  const filePath = localDiskAdapter.getAudioFilePath(params.storedFileName);
  const sha256 = filePath ? await computeFileSha256(filePath) : null;

  const entry: AudioEntry = {
    surahNumber: params.surahNumber,
    source: 'uploaded',
    originalFileName: params.originalFileName,
    storedFileName: params.storedFileName,
    mimeType: params.mimeType || 'audio/mp4',
    sizeBytes: params.sizeBytes,
    durationSeconds:
      params.durationSeconds && Number.isFinite(params.durationSeconds) && params.durationSeconds > 0
        ? Math.round(params.durationSeconds)
        : def.defaultPlaceholderSeconds,
    uploadedAt: new Date().toISOString(),
    sha256,
    streamUrl: `/api/audio/${params.surahNumber}`,
    downloadUrl: `/api/audio/${params.surahNumber}/download`,
    notes: params.notes || 'Uploaded Malam Khamisu audio recording.',
  };

  persisted.entries[key] = entry;
  persisted.updatedAt = new Date().toISOString();
  writePersisted(persisted);

  return { ...def, audio: entry };
}

export function resetSurahToPlaceholder(surahNumber: number): SurahCatalogueItem {
  const def = JUZU_AMMA_SURAHS.find((s) => s.number === surahNumber);
  if (!def) {
    throw new Error(`Invalid Juz'u Amma Surah number: ${surahNumber}`);
  }

  const persisted = readPersisted();
  const key = String(surahNumber);
  const previous = persisted.entries[key];
  if (previous && previous.source === 'uploaded' && previous.storedFileName) {
    localDiskAdapter.deleteAudioFile(previous.storedFileName);
  }

  const placeholder = createPlaceholderEntry(def.number, def.defaultPlaceholderSeconds);
  persisted.entries[key] = placeholder;
  persisted.updatedAt = new Date().toISOString();
  writePersisted(persisted);

  return { ...def, audio: placeholder };
}

export function updateReciterMeta(partial: Partial<ReciterMeta>): ReciterMeta {
  const persisted = readPersisted();
  const updated: ReciterMeta = {
    ...persisted.reciter,
    name: typeof partial.name === 'string' && partial.name.trim() ? partial.name.trim() : persisted.reciter.name,
    editionNote:
      typeof partial.editionNote === 'string'
        ? partial.editionNote.trim().slice(0, 400)
        : persisted.reciter.editionNote,
    publicBaseUrl:
      typeof partial.publicBaseUrl === 'string'
        ? partial.publicBaseUrl.trim().replace(/\/+$/, '').slice(0, 300)
        : persisted.reciter.publicBaseUrl,
  };
  persisted.reciter = updated;
  persisted.updatedAt = new Date().toISOString();
  writePersisted(persisted);
  return updated;
}
