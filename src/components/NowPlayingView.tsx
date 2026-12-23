import React from 'react';
import {
  Check,
  Download,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Square,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration } from '../../shared/juzuAmma.ts';
import { useAudioPlayer } from '../context/AudioPlayerContext.tsx';
import { RECITER_EMBLEM_IMAGE } from '../lib/assets.ts';
import { ResilientArtwork, SurahStarBadge } from './GeometricMark.tsx';

interface NowPlayingViewProps {
  onOpenManager: (preselectSurah?: number) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

export const NowPlayingView: React.FC<NowPlayingViewProps> = ({ onOpenManager }) => {
  const {
    catalogue,
    currentSurah,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    volume,
    isMuted,
    playbackRate,
    repeatMode,
    autoAdvance,
    isPlayingOfflineCopy,
    playerError,
    offlineMap,
    downloadingSurahs,
    selectSurah,
    togglePlayPause,
    stop,
    seek,
    skipBy,
    nextSurah,
    previousSurah,
    setVolume,
    toggleMute,
    setPlaybackRate,
    cycleRepeatMode,
    setAutoAdvance,
    downloadForOffline,
    removeOfflineCopy,
  } = useAudioPlayer();

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const isOfflineSaved = !!offlineMap[currentSurah.number];
  const isDownloading = !!downloadingSurahs[currentSurah.number];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-10 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Main Sanctuary Player Column */}
        <section className="rounded-3xl border border-[#D4AF37]/20 bg-gradient-to-b from-[#0B2219] to-[#061610] p-6 sm:p-10 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A9B8B0]">
            <span>
              Juz&apos;u Amma <span aria-hidden="true">·</span> Hizb {currentSurah.hizb}{' '}
              <span aria-hidden="true">·</span> Surah {currentSurah.number} of 114
            </span>
            <span>
              {isPlayingOfflineCopy
                ? 'Playing offline copy'
                : currentSurah.audio.source === 'uploaded'
                  ? `Uploaded ${currentSurah.audio.originalFileName?.split('.').pop()?.toUpperCase() || 'MP4A'} recording`
                  : 'Placeholder preview tone'}
            </span>
          </div>

          {/* Medallion Centerpiece */}
          <div className="mt-8 flex flex-col items-center text-center">
            <div className="relative">
              <div
                aria-hidden="true"
                className={`absolute -inset-4 rounded-full bg-[#D4AF37]/10 blur-2xl transition-opacity duration-500 ${
                  isPlaying ? 'opacity-100' : 'opacity-40'
                }`}
              />
              <div
                className={`relative h-48 w-48 overflow-hidden rounded-full border-2 border-[#D4AF37]/45 p-2 sm:h-60 sm:w-60 ${
                  isPlaying ? 'medallion-spin' : ''
                }`}
              >
                <ResilientArtwork
                  src={RECITER_EMBLEM_IMAGE}
                  alt="Gold Rub el Hizb medallion artwork"
                  className="h-full w-full rounded-full"
                />
              </div>
            </div>

            <h1
              dir="rtl"
              lang="ar"
              className="font-arabic mt-7 text-4xl font-bold leading-snug text-[#E8C96B] sm:text-5xl"
            >
              سُورَةُ {currentSurah.arabicName}
            </h1>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#F5F1E6] sm:text-4xl">
              {currentSurah.number}. {currentSurah.transliteration}
            </h2>
            <p className="mt-1 text-sm text-[#A9B8B0]">
              {currentSurah.englishMeaning} <span aria-hidden="true">·</span>{' '}
              {currentSurah.ayahCount} ayahs <span aria-hidden="true">·</span>{' '}
              {currentSurah.revelationPlace}
            </p>
            <p className="mt-2 text-sm font-medium text-[#E2D9C4]">
              Recited by {catalogue.reciter.name}
            </p>
          </div>

          {/* Error or Placeholder Banner */}
          {playerError ? (
            <div className="mt-6 rounded-xl border border-amber-400/35 bg-amber-950/35 px-4 py-3 text-center text-sm text-amber-200">
              {playerError}
            </div>
          ) : (
            currentSurah.audio.source === 'placeholder' && (
              <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/20 bg-[#05130E]/70 px-4 py-3 sm:flex-row">
                <p className="text-xs text-[#C4D0C9]">
                  This Surah currently plays a gentle placeholder cue tone. Assign Malam Khamisu&apos;s MP4A / M4A file to hear the recitation.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenManager(currentSurah.number)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 px-3 py-1.5 text-xs font-medium text-[#E8C96B] transition-colors hover:bg-[#D4AF37]/15"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Audio</span>
                </button>
              </div>
            )
          )}

          {/* Seek Scrubber */}
          <div className="mt-8">
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={Math.min(currentTime, duration > 0 ? duration : 1)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek Surah progress"
              style={{
                background: `linear-gradient(to right, #D4AF37 ${progressPct}%, rgba(245,241,230,0.14) ${progressPct}%)`,
              }}
              className="gold-slider h-1.5 w-full rounded-full"
            />
            <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums text-[#A9B8B0]">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* Primary Transport Controls */}
          <div className="mt-6 flex items-center justify-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={`Repeat mode: ${repeatMode}`}
              title={`Repeat: ${repeatMode === 'none' ? 'Off' : repeatMode === 'surah' ? 'Current Surah' : 'Full Juz'}`}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 ${
                repeatMode === 'none'
                  ? 'text-[#A9B8B0] hover:bg-[#0F2A20] hover:text-[#F5F1E6]'
                  : 'bg-[#D4AF37]/15 text-[#E8C96B]'
              }`}
            >
              {repeatMode === 'surah' ? (
                <Repeat1 className="h-[18px] w-[18px]" />
              ) : (
                <Repeat className="h-[18px] w-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => skipBy(-10)}
              aria-label="Rewind 10 seconds"
              className="hidden h-11 w-11 items-center justify-center rounded-full text-[#C4D0C9] transition-colors hover:bg-[#0F2A20] hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 sm:inline-flex"
            >
              <RotateCcw className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => void previousSurah()}
              aria-label="Previous Surah"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full text-[#F5F1E6] transition-colors hover:bg-[#0F2A20] hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
            >
              <SkipBack className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => void togglePlayPause()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#D4AF37] text-[#05130E] shadow-lg shadow-[#D4AF37]/15 transition-transform duration-150 hover:scale-[1.03] hover:bg-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96B]"
            >
              {isBuffering ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-7 w-7 fill-current" />
              ) : (
                <Play className="h-7 w-7 translate-x-[2px] fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void nextSurah()}
              aria-label="Next Surah"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full text-[#F5F1E6] transition-colors hover:bg-[#0F2A20] hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
            >
              <SkipForward className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => skipBy(10)}
              aria-label="Forward 10 seconds"
              className="hidden h-11 w-11 items-center justify-center rounded-full text-[#C4D0C9] transition-colors hover:bg-[#0F2A20] hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 sm:inline-flex"
            >
              <RotateCw className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={stop}
              aria-label="Stop and reset to start"
              title="Stop"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#A9B8B0] transition-colors hover:bg-[#0F2A20] hover:text-[#F5F1E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          </div>

          {/* Secondary Utility Controls */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#D4AF37]/15 pt-5">
            {/* Volume */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#A9B8B0] hover:bg-[#0F2A20] hover:text-[#F5F1E6]"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Audio volume"
                style={{
                  background: `linear-gradient(to right, #D4AF37 ${(isMuted ? 0 : volume) * 100}%, rgba(245,241,230,0.16) ${(isMuted ? 0 : volume) * 100}%)`,
                }}
                className="gold-slider h-1 w-24 rounded-full sm:w-28"
              />
            </div>

            {/* Playback Speed */}
            <div className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/15 bg-[#05130E]/70 p-0.5">
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`min-h-[30px] rounded-md px-2.5 font-mono text-xs tabular-nums transition-colors ${
                    playbackRate === rate
                      ? 'bg-[#D4AF37] font-semibold text-[#05130E]'
                      : 'text-[#A9B8B0] hover:text-[#F5F1E6]'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            {/* Auto-advance & Offline */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoAdvance(!autoAdvance)}
                className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                  autoAdvance
                    ? 'border-[#D4AF37]/45 bg-[#D4AF37]/12 text-[#E8C96B]'
                    : 'border-[#F5F1E6]/12 text-[#A9B8B0] hover:text-[#F5F1E6]'
                }`}
              >
                Auto-next {autoAdvance ? 'On' : 'Off'}
              </button>

              <button
                type="button"
                onClick={() =>
                  void (isOfflineSaved
                    ? removeOfflineCopy(currentSurah.number)
                    : downloadForOffline(currentSurah.number))
                }
                disabled={isDownloading}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                  isOfflineSaved
                    ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#E8C96B]'
                    : 'border-[#F5F1E6]/15 text-[#F5F1E6] hover:border-[#D4AF37]/45'
                }`}
              >
                {isDownloading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : isOfflineSaved ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>{isOfflineSaved ? 'Saved Offline' : 'Save Offline'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Queue Sidebar */}
        <aside className="rounded-3xl border border-[#D4AF37]/16 bg-[#081912]/90 lg:col-span-4">
          <div className="border-b border-[#D4AF37]/14 px-5 py-4">
            <h3 className="font-display text-2xl font-semibold text-[#F5F1E6]">
              Juz&apos;u Amma Queue
            </h3>
            <p className="text-xs text-[#A9B8B0]">
              37 Surahs in Quranic order · Background playback enabled
            </p>
          </div>
          <div className="max-h-[540px] overflow-y-auto divide-y divide-[#D4AF37]/10">
            {catalogue.surahs.map((s) => {
              const active = s.number === currentSurah.number;
              return (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => void selectSurah(s.number, true)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                    active ? 'bg-[#0F2A20]' : 'hover:bg-[#0B2219]'
                  }`}
                >
                  <SurahStarBadge number={s.number} active={active} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`truncate text-sm font-semibold ${
                          active ? 'text-[#E8C96B]' : 'text-[#F5F1E6]'
                        }`}
                      >
                        {s.transliteration}
                      </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic shrink-0 text-lg text-[#E8C96B]/90"
                      >
                        {s.arabicName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#A9B8B0]">
                      <span>Hizb {s.hizb}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDuration(s.audio.durationSeconds)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{s.audio.source === 'uploaded' ? (s.audio.originalFileName?.split('.').pop()?.toUpperCase() || 'MP4A') : 'Placeholder'}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
