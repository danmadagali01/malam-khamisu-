import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileAudio,
  Loader2,
  Play,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  type CatalogueResponse,
  detectSurahNumberFromFilename,
  formatBytes,
  formatDuration,
} from '../../shared/juzuAmma.ts';
import { useAudioPlayer } from '../context/AudioPlayerContext.tsx';
import { SurahStarBadge } from './GeometricMark.tsx';

interface PendingUpload {
  id: string;
  file: File;
  surahNumber: number;
  detectedDuration: number | null;
  status: 'ready' | 'uploading' | 'done' | 'error';
  error?: string;
}

interface AudioManagerViewProps {
  preselectedSurah?: number | null;
  onClearPreselect?: () => void;
}

function readAudioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const audio = document.createElement('audio');
    const url = URL.createObjectURL(file);
    const cleanup = () => {
      URL.revokeObjectURL(url);
      audio.src = '';
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
      cleanup();
      resolve(d);
    };
    audio.onerror = () => {
      cleanup();
      resolve(null);
    };
    audio.src = url;
  });
}

export const AudioManagerView: React.FC<AudioManagerViewProps> = ({
  preselectedSurah,
  onClearPreselect,
}) => {
  const {
    catalogue,
    applyCatalogueUpdate,
    selectSurah,
    currentSurah,
    reloadCurrentTrackSource,
    removeOfflineCopy,
    offlineMap,
  } = useAudioPlayer();

  const [pendingQueue, setPendingQueue] = useState<PendingUpload[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploadingQueue, setIsUploadingQueue] = useState(false);
  const [slotUploading, setSlotUploading] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const bulkInputRef = useRef<HTMLInputElement | null>(null);
  const rowFileInputsRef = useRef<Record<number, HTMLInputElement | null>>({});
  const highlightedRowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (preselectedSurah && highlightedRowRef.current) {
      highlightedRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [preselectedSurah]);

  const queueFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      const added: PendingUpload[] = [];
      for (const file of list) {
        const autoSurah = detectSurahNumberFromFilename(file.name);
        const duration = await readAudioDuration(file);
        added.push({
          id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          surahNumber: autoSurah || preselectedSurah || 78,
          detectedDuration: duration,
          status: 'ready',
        });
      }
      setPendingQueue((prev) => [...prev, ...added]);
      setErrorBanner(null);
    },
    [preselectedSurah]
  );

  const uploadSingleToServer = useCallback(
    async (file: File, surahNumber: number, durationSeconds?: number | null) => {
      const formData = new FormData();
      formData.append('file', file);
      if (durationSeconds && durationSeconds > 0) {
        formData.append('durationSeconds', String(Math.round(durationSeconds)));
      }

      const res = await fetch(`/api/audio/${surahNumber}`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || `Upload failed (${res.status})`);
      }
      const data = (await res.json()) as { catalogue: CatalogueResponse };
      applyCatalogueUpdate(data.catalogue);

      // Clear stale offline copy so next offline download grabs the real uploaded MP3
      if (offlineMap[surahNumber]) {
        await removeOfflineCopy(surahNumber);
      }
      if (currentSurah.number === surahNumber) {
        await reloadCurrentTrackSource(false);
      }
      return data.catalogue;
    },
    [applyCatalogueUpdate, currentSurah.number, offlineMap, reloadCurrentTrackSource, removeOfflineCopy]
  );

  const handleUploadQueue = async () => {
    const readyItems = pendingQueue.filter((item) => item.status === 'ready' || item.status === 'error');
    if (readyItems.length === 0) return;
    setIsUploadingQueue(true);
    setFeedback(null);
    setErrorBanner(null);
    let successCount = 0;

    for (const item of readyItems) {
      setPendingQueue((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, status: 'uploading', error: undefined } : p))
      );
      try {
        await uploadSingleToServer(item.file, item.surahNumber, item.detectedDuration);
        successCount++;
        setPendingQueue((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, status: 'done' } : p))
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setPendingQueue((prev) =>
          prev.map((p) => (p.id === item.id ? { ...p, status: 'error', error: msg } : p))
        );
      }
    }

    setIsUploadingQueue(false);
    if (successCount > 0) {
      setFeedback(`Uploaded ${successCount} recording${successCount === 1 ? '' : 's'} to the Juz'u Amma catalogue.`);
      if (onClearPreselect) onClearPreselect();
    }
  };

  const handleDirectSlotUpload = async (surahNumber: number, file: File) => {
    setSlotUploading(surahNumber);
    setFeedback(null);
    setErrorBanner(null);
    try {
      const duration = await readAudioDuration(file);
      await uploadSingleToServer(file, surahNumber, duration);
      setFeedback(`Assigned "${file.name}" to Surah ${surahNumber}.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not upload file.');
    } finally {
      setSlotUploading(null);
    }
  };

  const handleDeleteSlot = async (surahNumber: number) => {
    setSlotUploading(surahNumber);
    setFeedback(null);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/audio/${surahNumber}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { catalogue: CatalogueResponse };
      applyCatalogueUpdate(data.catalogue);
      if (offlineMap[surahNumber]) {
        await removeOfflineCopy(surahNumber);
      }
      if (currentSurah.number === surahNumber) {
        await reloadCurrentTrackSource(false);
      }
      setFeedback(`Surah ${surahNumber} reset to placeholder cue tone.`);
    } catch {
      setErrorBanner('Could not remove recording. Please try again.');
    } finally {
      setSlotUploading(null);
    }
  };

  const completionPct = Math.round(
    (catalogue.stats.uploadedCount / catalogue.stats.totalSurahs) * 100
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-wider text-[#E8C96B]">
            Audio Catalogue Management
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F1E6] sm:text-4xl">
            Upload Malam Khamisu Audio
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A9B8B0]">
            Assign your own local MP4A / M4A recordings to Surahs 78 through 114. Filenames containing a Surah number (such as <span className="font-mono text-[#E2D9C4]">078_An-Naba.mp4a</span> or <span className="font-mono text-[#E2D9C4]">112.m4a</span>) are matched automatically.
          </p>
        </div>

        <a
          href="/api/catalogue/export"
          download="malam-khamisu-juzu-amma-catalogue.json"
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/35 px-4 py-2 text-xs font-medium text-[#E8C96B] transition-colors hover:bg-[#D4AF37]/12"
        >
          <Download className="h-4 w-4" />
          <span>Export catalogue.json</span>
        </a>
      </div>

      {/* Catalogue Completion Strip */}
      <div className="mt-6 rounded-2xl border border-[#D4AF37]/16 bg-[#0A1E16] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
            <span className="font-semibold text-[#F5F1E6] tabular-nums">
              {catalogue.stats.uploadedCount} of 37 Surahs assigned
            </span>
            <span className="text-[#A9B8B0] tabular-nums">
              {catalogue.stats.placeholderCount} placeholders remaining
            </span>
            <span className="text-[#A9B8B0] tabular-nums">
              {formatBytes(catalogue.stats.totalUploadedBytes)} stored
            </span>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#E8C96B]">{completionPct}%</span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F5F1E6]/10">
          <div
            className="h-full bg-gradient-to-r from-[#9E822B] via-[#D4AF37] to-[#E8C96B] transition-[width] duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Bulk Drag-and-Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void queueFiles(e.dataTransfer.files);
        }}
        className={`mt-6 rounded-2xl border border-dashed px-6 py-10 text-center transition-colors ${
          isDragging
            ? 'border-[#E8C96B] bg-[#0F2A20]'
            : 'border-[#D4AF37]/30 bg-[#081912]/80 hover:border-[#D4AF37]/55'
        }`}
      >
        <input
          ref={bulkInputRef}
          type="file"
          accept=".mp4a,.m4a,.mp4,.aac,.mp3,.wav,.ogg,audio/mp4,audio/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              void queueFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <Upload className="mx-auto h-7 w-7 text-[#D4AF37]" aria-hidden="true" />
        <p className="mt-3 text-base font-medium text-[#F5F1E6]">
          Drop one or all 37 MP4A / M4A files here
        </p>
        <p className="mt-1 text-xs text-[#A9B8B0]">
          Accepts MP4A, M4A, MP4 audio, AAC, MP3, WAV, or OGG · Up to 150 MB per Surah
        </p>
        <button
          type="button"
          onClick={() => bulkInputRef.current?.click()}
          className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2 text-sm font-semibold text-[#05130E] transition-colors hover:bg-[#E8C96B]"
        >
          <FileAudio className="h-4 w-4" />
          <span>Choose Audio Files</span>
        </button>
      </div>

      {/* Feedback messages */}
      {feedback && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#0D291E] px-4 py-3 text-sm text-[#E8C96B]">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="text-[#A9B8B0] hover:text-[#F5F1E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {errorBanner && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss error"
            className="text-amber-200/70 hover:text-amber-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pending Upload Queue */}
      {pendingQueue.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#D4AF37]/25 bg-[#0A1E16] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#F5F1E6]">
              Pending Assignment ({pendingQueue.length})
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingQueue([])}
                disabled={isUploadingQueue}
                className="min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium text-[#A9B8B0] hover:text-[#F5F1E6]"
              >
                Clear List
              </button>
              <button
                type="button"
                onClick={() => void handleUploadQueue()}
                disabled={isUploadingQueue}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#05130E] hover:bg-[#E8C96B] disabled:opacity-60"
              >
                {isUploadingQueue ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Uploading…</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload All Queued</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#D4AF37]/12">
            {pendingQueue.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#F5F1E6]">{item.file.name}</p>
                  <p className="text-xs text-[#A9B8B0] tabular-nums">
                    {formatBytes(item.file.size)}
                    {item.detectedDuration ? ` · ${formatDuration(item.detectedDuration)}` : ''}
                    {item.status === 'done' && (
                      <span className="ml-2 text-[#E8C96B]">Uploaded</span>
                    )}
                    {item.error && (
                      <span className="ml-2 text-amber-300">{item.error}</span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Assign ${item.file.name} to Surah`}
                    value={item.surahNumber}
                    disabled={item.status === 'uploading' || item.status === 'done'}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPendingQueue((prev) =>
                        prev.map((p) => (p.id === item.id ? { ...p, surahNumber: val } : p))
                      );
                    }}
                    className="min-h-[38px] rounded-lg border border-[#D4AF37]/25 bg-[#05130E] px-3 text-xs text-[#F5F1E6] focus:border-[#D4AF37] focus:outline-none"
                  >
                    {catalogue.surahs.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {s.transliteration} ({s.arabicName})
                      </option>
                    ))}
                  </select>

                  {item.status === 'uploading' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                  ) : item.status === 'done' ? (
                    <CheckCircle2 className="h-4 w-4 text-[#E8C96B]" />
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingQueue((prev) => prev.filter((p) => p.id !== item.id))
                      }
                      aria-label={`Remove ${item.file.name} from queue`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#A9B8B0] hover:bg-[#0F2A20] hover:text-[#F5F1E6]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Structured 37-Surah Slot Table */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-[#D4AF37]/16 bg-[#081912]/90">
        <div className="border-b border-[#D4AF37]/14 px-5 py-4">
          <h2 className="font-display text-2xl font-semibold text-[#F5F1E6]">
            Surah Audio Assignments (78–114)
          </h2>
          <p className="text-xs text-[#A9B8B0]">
            Each Surah maps to a dedicated audio slot (MP4A / M4A recommended) served with HTTP 206 byte-range streaming.
          </p>
        </div>

        <div className="divide-y divide-[#D4AF37]/10">
          {catalogue.surahs.map((surah) => {
            const isUploaded = surah.audio.source === 'uploaded';
            const busy = slotUploading === surah.number;
            const isHighlighted = preselectedSurah === surah.number;
            return (
              <div
                key={surah.number}
                ref={isHighlighted ? highlightedRowRef : null}
                className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                  isHighlighted ? 'bg-[#0F2A20]' : 'hover:bg-[#0B2219]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <SurahStarBadge number={surah.number} active={isUploaded} size="sm" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold text-[#F5F1E6]">
                        {surah.transliteration}
                      </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-base text-[#E8C96B]"
                      >
                        {surah.arabicName}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#A9B8B0]">
                      {isUploaded ? (
                        <>
                          <span className="text-[#E8C96B]">Uploaded</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[200px]">
                            {surah.audio.originalFileName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatBytes(surah.audio.sizeBytes)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatDuration(surah.audio.durationSeconds)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>Placeholder tone</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#A9B8B0]/80">
                            {surah.suggestedFileName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <input
                    ref={(el) => {
                      rowFileInputsRef.current[surah.number] = el;
                    }}
                    type="file"
                    accept=".mp4a,.m4a,.mp4,.aac,.mp3,.wav,.ogg,audio/mp4,audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void handleDirectSlotUpload(surah.number, file);
                        e.target.value = '';
                      }
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => void selectSurah(surah.number, true)}
                    aria-label={`Preview ${surah.transliteration}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#F5F1E6]/12 text-[#D5DDD9] hover:border-[#D4AF37]/45 hover:text-[#E8C96B]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => rowFileInputsRef.current[surah.number]?.click()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 px-3 py-1.5 text-xs font-medium text-[#E8C96B] transition-colors hover:bg-[#D4AF37]/14 disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{isUploaded ? 'Replace' : 'Assign File'}</span>
                  </button>

                  {isUploaded && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeleteSlot(surah.number)}
                      aria-label={`Remove uploaded audio for ${surah.transliteration}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#A9B8B0] transition-colors hover:bg-amber-950/50 hover:text-amber-200 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
