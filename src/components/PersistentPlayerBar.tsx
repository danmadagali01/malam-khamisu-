import React from 'react';
import {
  ChevronUp,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatDuration } from '../../shared/juzuAmma.ts';
import { useAudioPlayer } from '../context/AudioPlayerContext.tsx';
import { RECITER_EMBLEM_IMAGE } from '../lib/assets.ts';
import { ResilientArtwork } from './GeometricMark.tsx';

interface PersistentPlayerBarProps {
  onOpenFullPlayer: () => void;
}

export const PersistentPlayerBar: React.FC<PersistentPlayerBarProps> = ({
  onOpenFullPlayer,
}) => {
  const {
    catalogue,
    currentSurah,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    isMuted,
    isPlayingOfflineCopy,
    togglePlayPause,
    stop,
    seek,
    nextSurah,
    previousSurah,
    toggleMute,
  } = useAudioPlayer();

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D4AF37]/20 bg-[#061811]/95 backdrop-blur-lg pb-safe"
      role="region"
      aria-label="Audio player bar"
    >
      {/* Top interactive hairline progress scrubber */}
      <div className="relative h-1 w-full bg-[#F5F1E6]/10">
        <div
          className="h-full bg-gradient-to-r from-[#9E822B] via-[#D4AF37] to-[#E8C96B] transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
        <input
          type="range"
          min={0}
          max={duration > 0 ? duration : 1}
          step={0.1}
          value={Math.min(currentTime, duration > 0 ? duration : 1)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Seek audio position"
          className="absolute inset-x-0 -top-2 h-5 w-full cursor-pointer opacity-0"
        />
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:h-[72px] sm:gap-6 sm:px-6 lg:px-8">
        {/* Track Info — click opens full Now Playing sanctuary */}
        <button
          type="button"
          onClick={onOpenFullPlayer}
          className="group flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 rounded-lg py-1"
        >
          <ResilientArtwork
            src={RECITER_EMBLEM_IMAGE}
            alt="Malam Khamisu Juz'u Amma emblem"
            className="h-10 w-10 shrink-0 rounded-lg border border-[#D4AF37]/25 sm:h-12 sm:w-12"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="truncate text-sm font-semibold text-[#F5F1E6] group-hover:text-[#E8C96B] transition-colors">
                {currentSurah.number}. {currentSurah.transliteration}
              </span>
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic hidden shrink-0 text-base text-[#E8C96B] sm:inline"
              >
                {currentSurah.arabicName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate text-xs text-[#A9B8B0]">
              <span className="truncate">{catalogue.reciter.name}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">
                {isPlayingOfflineCopy
                  ? 'Offline'
                  : currentSurah.audio.source === 'uploaded'
                    ? (currentSurah.audio.originalFileName?.split('.').pop()?.toUpperCase() || 'MP4A')
                    : 'Placeholder'}
              </span>
            </div>
          </div>
        </button>

        {/* Transport Controls */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => void previousSurah()}
            aria-label="Previous Surah"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#D5DDD9] transition-colors hover:bg-[#0F2A20] hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <SkipBack className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => void togglePlayPause()}
            aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#D4AF37] text-[#05130E] transition-colors hover:bg-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96B] sm:h-11 sm:w-11"
          >
            {isBuffering ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 translate-x-[1px] fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={stop}
            aria-label="Stop recitation"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-[#A9B8B0] transition-colors hover:bg-[#0F2A20] hover:text-[#F5F1E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 sm:inline-flex"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={() => void nextSurah()}
            aria-label="Next Surah"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#D5DDD9] transition-colors hover:bg-[#0F2A20] hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <SkipForward className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </button>
        </div>

        {/* Time & Expand (Desktop) */}
        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <span className="font-mono text-xs tabular-nums text-[#A9B8B0]">
            {formatDuration(currentTime)} <span className="text-[#A9B8B0]/50">/</span>{' '}
            {formatDuration(duration)}
          </span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#A9B8B0] transition-colors hover:bg-[#0F2A20] hover:text-[#F5F1E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenFullPlayer}
            aria-label="Open full player"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#D4AF37] transition-colors hover:bg-[#0F2A20] hover:text-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
