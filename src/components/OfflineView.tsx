import React, { useState } from 'react';
import { Check, Download, HardDrive, Loader2, Play, Trash2 } from 'lucide-react';
import { formatBytes, formatDuration } from '../../shared/juzuAmma.ts';
import { useAudioPlayer } from '../context/AudioPlayerContext.tsx';
import { SurahStarBadge } from './GeometricMark.tsx';

export const OfflineView: React.FC = () => {
  const {
    catalogue,
    offlineMap,
    downloadingSurahs,
    totalOfflineBytes,
    downloadForOffline,
    removeOfflineCopy,
    clearAllOffline,
    downloadAllUploadedOffline,
    selectSurah,
  } = useAudioPlayer();

  const [isBatchDownloading, setIsBatchDownloading] = useState(false);

  const savedEntries = Object.values(offlineMap).sort((a, b) => a.surahNumber - b.surahNumber);
  const uploadedNotSaved = catalogue.surahs.filter(
    (s) => s.audio.source === 'uploaded' && !offlineMap[s.number]
  );

  const handleBatchUploaded = async () => {
    setIsBatchDownloading(true);
    try {
      await downloadAllUploadedOffline();
    } finally {
      setIsBatchDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-wider text-[#E8C96B]">
            Offline Audio Storage
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F1E6] sm:text-4xl">
            Downloads &amp; Offline Listening
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A9B8B0]">
            Audio saved here is stored directly inside your browser&apos;s IndexedDB cache for uninterrupted listening when traveling or offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {uploadedNotSaved.length > 0 && (
            <button
              type="button"
              disabled={isBatchDownloading}
              onClick={() => void handleBatchUploaded()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#05130E] hover:bg-[#E8C96B] disabled:opacity-60"
            >
              {isBatchDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Download All Uploaded ({uploadedNotSaved.length})</span>
            </button>
          )}
          {savedEntries.length > 0 && (
            <button
              type="button"
              onClick={() => void clearAllOffline()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#F5F1E6]/18 px-4 py-2 text-xs font-medium text-[#C4D0C9] hover:border-amber-400/40 hover:text-amber-200"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Storage Summary */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#D4AF37]/16 bg-[#0A1E16] p-5">
          <div className="flex items-center gap-2 text-xs text-[#A9B8B0]">
            <HardDrive className="h-4 w-4 text-[#D4AF37]" />
            <span>Device Cache Used</span>
          </div>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#F5F1E6]">
            {formatBytes(totalOfflineBytes)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/16 bg-[#0A1E16] p-5">
          <p className="text-xs text-[#A9B8B0]">Surahs Saved Offline</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#E8C96B]">
            {savedEntries.length} / 37
          </p>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/16 bg-[#0A1E16] p-5">
          <p className="text-xs text-[#A9B8B0]">Uploaded Audio Ready</p>
          <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#F5F1E6]">
            {catalogue.stats.uploadedCount} / 37
          </p>
        </div>
      </div>

      {/* Saved List */}
      <section className="mt-8 overflow-hidden rounded-2xl border border-[#D4AF37]/16 bg-[#081912]/90">
        <div className="border-b border-[#D4AF37]/14 px-5 py-4">
          <h2 className="font-display text-2xl font-semibold text-[#F5F1E6]">
            Offline Surah Library
          </h2>
          <p className="text-xs text-[#A9B8B0]">
            Save individual Surahs now or batch-download your uploaded recordings once assigned.
          </p>
        </div>

        <div className="divide-y divide-[#D4AF37]/10">
          {catalogue.surahs.map((surah) => {
            const saved = offlineMap[surah.number];
            const busy = !!downloadingSurahs[surah.number];
            return (
              <div
                key={surah.number}
                className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#0B2219] sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <SurahStarBadge number={surah.number} active={!!saved} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="truncate text-sm font-semibold text-[#F5F1E6]">
                        {surah.transliteration}
                      </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic hidden shrink-0 text-base text-[#E8C96B] sm:inline"
                      >
                        {surah.arabicName}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#A9B8B0]">
                      <span className="font-mono tabular-nums">
                        {formatDuration(surah.audio.durationSeconds)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {saved
                          ? `Saved (${formatBytes(saved.sizeBytes)})`
                          : surah.audio.source === 'uploaded'
                            ? `Uploaded ${surah.audio.originalFileName?.split('.').pop()?.toUpperCase() || 'MP4A'} available`
                            : 'Placeholder tone'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {saved && (
                    <button
                      type="button"
                      onClick={() => void selectSurah(surah.number, true)}
                      aria-label={`Play offline copy of ${surah.transliteration}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4AF37]/30 text-[#E8C96B] hover:bg-[#D4AF37]/15"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>
                  )}

                  {saved ? (
                    <button
                      type="button"
                      onClick={() => void removeOfflineCopy(surah.number)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/12 px-3 text-xs font-medium text-[#E8C96B] hover:bg-amber-950/50 hover:text-amber-200 hover:border-amber-400/40"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Saved</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void downloadForOffline(surah.number)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#F5F1E6]/18 px-3 text-xs font-medium text-[#F5F1E6] hover:border-[#D4AF37]/45 hover:text-[#E8C96B] disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>Save Offline</span>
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
