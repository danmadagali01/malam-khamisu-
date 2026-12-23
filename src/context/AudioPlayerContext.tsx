import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  type CatalogueResponse,
  DEFAULT_RECITER_META,
  JUZU_AMMA_SURAHS,
  type SurahCatalogueItem,
} from '../../shared/juzuAmma.ts';
import {
  type OfflineAudioSummary,
  clearAllOfflineAudio,
  deleteOfflineAudio,
  getOfflineAudio,
  listOfflineSummaries,
  saveOfflineAudio,
} from '../lib/offlineStore.ts';

export type RepeatMode = 'none' | 'surah' | 'juz';

function buildFallbackCatalogue(): CatalogueResponse {
  const surahs: SurahCatalogueItem[] = JUZU_AMMA_SURAHS.map((s) => ({
    ...s,
    audio: {
      surahNumber: s.number,
      source: 'placeholder',
      originalFileName: null,
      storedFileName: null,
      mimeType: 'audio/wav',
      sizeBytes: 0,
      durationSeconds: s.defaultPlaceholderSeconds,
      uploadedAt: null,
      sha256: null,
      streamUrl: `/api/audio/${s.number}`,
      downloadUrl: `/api/audio/${s.number}/download`,
      notes: 'Placeholder preview tone.',
    },
  }));
  return {
    schemaVersion: '1.0.0',
    updatedAt: new Date().toISOString(),
    reciter: DEFAULT_RECITER_META,
    stats: {
      totalSurahs: surahs.length,
      uploadedCount: 0,
      placeholderCount: surahs.length,
      totalUploadedBytes: 0,
      totalDurationSeconds: surahs.reduce((sum, s) => sum + s.audio.durationSeconds, 0),
    },
    surahs,
  };
}

interface AudioPlayerContextValue {
  catalogue: CatalogueResponse;
  isLoadingCatalogue: boolean;
  catalogueError: string | null;
  refreshCatalogue: () => Promise<void>;
  applyCatalogueUpdate: (next: CatalogueResponse) => void;

  // Player state
  currentSurah: SurahCatalogueItem;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  repeatMode: RepeatMode;
  autoAdvance: boolean;
  isPlayingOfflineCopy: boolean;
  playerError: string | null;

  // Transport controls
  selectSurah: (surahNumber: number, autoPlay?: boolean) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  seek: (timeSeconds: number) => void;
  skipBy: (deltaSeconds: number) => void;
  nextSurah: () => Promise<void>;
  previousSurah: () => Promise<void>;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setPlaybackRate: (rate: number) => void;
  cycleRepeatMode: () => void;
  setAutoAdvance: (enabled: boolean) => void;

  // Offline downloads
  offlineMap: Record<number, OfflineAudioSummary>;
  downloadingSurahs: Record<number, boolean>;
  totalOfflineBytes: number;
  downloadForOffline: (surahNumber: number) => Promise<void>;
  removeOfflineCopy: (surahNumber: number) => Promise<void>;
  clearAllOffline: () => Promise<void>;
  downloadAllUploadedOffline: () => Promise<void>;
  refreshOfflineList: () => Promise<void>;

  // Reload active track (e.g. after uploading a new audio file for current Surah)
  reloadCurrentTrackSource: (autoPlay?: boolean) => Promise<void>;
}

const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

const LAST_SURAH_KEY = 'malam-khamisu:last-surah';
const VOLUME_KEY = 'malam-khamisu:volume';

export const AudioPlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [catalogue, setCatalogue] = useState<CatalogueResponse>(() => buildFallbackCatalogue());
  const [isLoadingCatalogue, setIsLoadingCatalogue] = useState(true);
  const [catalogueError, setCatalogueError] = useState<string | null>(null);

  const [currentSurahNumber, setCurrentSurahNumber] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(LAST_SURAH_KEY));
      if (saved >= 78 && saved <= 114) return saved;
    } catch {
      // ignore storage errors
    }
    return 78;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(18);
  const [volume, setVolumeState] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(VOLUME_KEY));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 1) return saved;
    } catch {
      // ignore
    }
    return 0.9;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('juz');
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isPlayingOfflineCopy, setIsPlayingOfflineCopy] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);

  const [offlineMap, setOfflineMap] = useState<Record<number, OfflineAudioSummary>>({});
  const [downloadingSurahs, setDownloadingSurahs] = useState<Record<number, boolean>>({});

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const loadedKeyRef = useRef<string | null>(null);

  const currentSurah = useMemo(() => {
    return (
      catalogue.surahs.find((s) => s.number === currentSurahNumber) || catalogue.surahs[0]
    );
  }, [catalogue.surahs, currentSurahNumber]);

  const currentSurahRef = useRef(currentSurah);
  currentSurahRef.current = currentSurah;

  const catalogueRef = useRef(catalogue);
  catalogueRef.current = catalogue;

  const repeatModeRef = useRef(repeatMode);
  repeatModeRef.current = repeatMode;

  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;

  const refreshOfflineList = useCallback(async () => {
    const list = await listOfflineSummaries();
    const map: Record<number, OfflineAudioSummary> = {};
    for (const item of list) {
      map[item.surahNumber] = item;
    }
    setOfflineMap(map);
  }, []);

  const refreshCatalogue = useCallback(async () => {
    try {
      setCatalogueError(null);
      const res = await fetch('/api/catalogue');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as CatalogueResponse;
      setCatalogue(data);
    } catch {
      setCatalogueError('Working with cached Surah index while backend catalogue is unreachable.');
    } finally {
      setIsLoadingCatalogue(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalogue();
    refreshOfflineList();
  }, [refreshCatalogue, refreshOfflineList]);

  useEffect(() => {
    const audio = audioRef.current;
    if ((!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) && currentSurah.audio.durationSeconds > 0) {
      setDuration(currentSurah.audio.durationSeconds);
    }
  }, [currentSurah.audio.durationSeconds]);

  useEffect(() => {
    try {
      localStorage.setItem(LAST_SURAH_KEY, String(currentSurahNumber));
    } catch {
      // ignore
    }
  }, [currentSurahNumber]);

  const revokeActiveObjectUrl = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  const resolveAndLoadSource = useCallback(
    async (surah: SurahCatalogueItem, forceReload = false): Promise<string> => {
      const audio = audioRef.current;
      if (!audio) return '';

      const sourceVersionKey = `${surah.number}:${surah.audio.source}:${surah.audio.uploadedAt || 'placeholder'}`;
      if (!forceReload && loadedKeyRef.current === sourceVersionKey && audio.src) {
        return audio.src;
      }

      revokeActiveObjectUrl();
      setPlayerError(null);

      // Prefer offline copy stored in IndexedDB when available and matching uploaded version (or offline)
      const offlineRecord = await getOfflineAudio(surah.number);
      const shouldUseOffline =
        offlineRecord &&
        (offlineRecord.source === surah.audio.source || !navigator.onLine);

      if (shouldUseOffline && offlineRecord) {
        const blobUrl = URL.createObjectURL(offlineRecord.blob);
        activeObjectUrlRef.current = blobUrl;
        audio.src = blobUrl;
        setIsPlayingOfflineCopy(true);
      } else {
        const cacheBust = surah.audio.uploadedAt
          ? `?v=${encodeURIComponent(surah.audio.uploadedAt)}`
          : '';
        audio.src = `${surah.audio.streamUrl}${cacheBust}`;
        setIsPlayingOfflineCopy(false);
      }

      loadedKeyRef.current = sourceVersionKey;
      audio.playbackRate = playbackRate;
      audio.volume = isMuted ? 0 : volume;
      audio.load();
      return audio.src;
    },
    [isMuted, playbackRate, revokeActiveObjectUrl, volume]
  );

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      setPlayerError(null);
      await resolveAndLoadSource(currentSurahRef.current);
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Tap Play again to start audio playback.'
          : 'Unable to play this audio recording right now.';
      setPlayerError(msg);
      setIsPlaying(false);
    }
  }, [resolveAndLoadSource]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);
  }, []);

  const selectSurah = useCallback(
    async (surahNumber: number, autoPlay = true) => {
      const target = catalogueRef.current.surahs.find((s) => s.number === surahNumber);
      if (!target) return;
      setCurrentSurahNumber(surahNumber);
      setCurrentTime(0);
      setDuration(target.audio.durationSeconds || target.defaultPlaceholderSeconds);
      setPlayerError(null);

      await resolveAndLoadSource(target, true);
      if (autoPlay && audioRef.current) {
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      } else {
        setIsPlaying(false);
      }
    },
    [resolveAndLoadSource]
  );

  const togglePlayPause = useCallback(async () => {
    if (isPlaying) {
      pause();
    } else {
      await play();
    }
  }, [isPlaying, pause, play]);

  const seek = useCallback((timeSeconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxDur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
    const clamped = Math.max(0, Math.min(maxDur, timeSeconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const skipBy = useCallback(
    (deltaSeconds: number) => {
      seek((audioRef.current?.currentTime ?? currentTime) + deltaSeconds);
    },
    [currentTime, seek]
  );

  const nextSurah = useCallback(async () => {
    const list = catalogueRef.current.surahs;
    const idx = list.findIndex((s) => s.number === currentSurahRef.current.number);
    const nextIdx = (idx + 1) % list.length;
    await selectSurah(list[nextIdx].number, true);
  }, [selectSurah]);

  const previousSurah = useCallback(async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      seek(0);
      return;
    }
    const list = catalogueRef.current.surahs;
    const idx = list.findIndex((s) => s.number === currentSurahRef.current.number);
    const prevIdx = (idx - 1 + list.length) % list.length;
    await selectSurah(list[prevIdx].number, true);
  }, [seek, selectSurah]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) audioRef.current.volume = clamped;
    try {
      localStorage.setItem(VOLUME_KEY, String(clamped));
    } catch {
      // ignore
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume || 0.9;
      }
      return next;
    });
  }, [volume]);

  const setPlaybackRate = useCallback((rate: number) => {
    setPlaybackRateState(rate);
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }, []);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => (prev === 'none' ? 'juz' : prev === 'juz' ? 'surah' : 'none'));
  }, []);

  const applyCatalogueUpdate = useCallback((next: CatalogueResponse) => {
    setCatalogue(next);
  }, []);

  const reloadCurrentTrackSource = useCallback(
    async (autoPlay = false) => {
      const fresh =
        catalogueRef.current.surahs.find((s) => s.number === currentSurahRef.current.number) ||
        currentSurahRef.current;
      await resolveAndLoadSource(fresh, true);
      if (autoPlay && audioRef.current) {
        try {
          await audioRef.current.play();
          setIsPlaying(true);
        } catch {
          setIsPlaying(false);
        }
      }
    },
    [resolveAndLoadSource]
  );

  // Sync audio element volume & playback rate
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
    audio.playbackRate = playbackRate;
  }, [isMuted, playbackRate, volume]);

  // Preload initial Surah metadata cleanly without autoplay
  useEffect(() => {
    resolveAndLoadSource(currentSurah);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wire Media Session API for lock screen, Bluetooth & background controls
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${currentSurah.number}. ${currentSurah.transliteration} · ${currentSurah.arabicName}`,
        artist: catalogue.reciter.name,
        album: `${catalogue.reciter.collection} (30th Juz)`,
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });

      navigator.mediaSession.setActionHandler('play', () => void play());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('stop', () => stop());
      navigator.mediaSession.setActionHandler('previoustrack', () => void previousSurah());
      navigator.mediaSession.setActionHandler('nexttrack', () => void nextSurah());
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        skipBy(-(details.seekOffset || 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        skipBy(details.seekOffset || 10);
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seek(details.seekTime);
      });
    } catch {
      // MediaSession not fully supported on this browser
    }
  }, [
    catalogue.reciter.collection,
    catalogue.reciter.name,
    currentSurah,
    nextSurah,
    pause,
    play,
    previousSurah,
    seek,
    skipBy,
    stop,
  ]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      if ('setPositionState' in navigator.mediaSession && duration > 0) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate,
          position: Math.min(currentTime, duration),
        });
      }
    } catch {
      // ignore unsupported positionState
    }
  }, [currentTime, duration, isPlaying, playbackRate]);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      revokeActiveObjectUrl();
    };
  }, [revokeActiveObjectUrl]);

  const downloadForOffline = useCallback(
    async (surahNumber: number) => {
      const target = catalogueRef.current.surahs.find((s) => s.number === surahNumber);
      if (!target) return;
      setDownloadingSurahs((prev) => ({ ...prev, [surahNumber]: true }));
      try {
        const res = await fetch(target.audio.streamUrl);
        if (!res.ok) throw new Error(`Download failed (${res.status})`);
        const blob = await res.blob();
        const fileName =
          target.audio.originalFileName ||
          (target.audio.source === 'uploaded'
            ? target.suggestedFileName
            : target.suggestedFileName.replace(/\.(mp4a|m4a|mp3)$/i, '_placeholder.wav'));
        await saveOfflineAudio({
          surahNumber,
          blob,
          mimeType: blob.type || target.audio.mimeType,
          sizeBytes: blob.size,
          source: target.audio.source,
          downloadedAt: new Date().toISOString(),
          fileName,
        });
        await refreshOfflineList();
      } finally {
        setDownloadingSurahs((prev) => {
          const next = { ...prev };
          delete next[surahNumber];
          return next;
        });
      }
    },
    [refreshOfflineList]
  );

  const removeOfflineCopy = useCallback(
    async (surahNumber: number) => {
      await deleteOfflineAudio(surahNumber);
      await refreshOfflineList();
      if (currentSurahRef.current.number === surahNumber) {
        setIsPlayingOfflineCopy(false);
      }
    },
    [refreshOfflineList]
  );

  const clearAllOffline = useCallback(async () => {
    await clearAllOfflineAudio();
    await refreshOfflineList();
    setIsPlayingOfflineCopy(false);
  }, [refreshOfflineList]);

  const downloadAllUploadedOffline = useCallback(async () => {
    const targets = catalogueRef.current.surahs.filter((s) => s.audio.source === 'uploaded');
    for (const s of targets) {
      await downloadForOffline(s.number);
    }
  }, [downloadForOffline]);

  const totalOfflineBytes = useMemo(() => {
    return Object.values(offlineMap).reduce((sum, item) => sum + item.sizeBytes, 0);
  }, [offlineMap]);

  const handleEnded = useCallback(() => {
    const mode = repeatModeRef.current;
    if (mode === 'surah') {
      seek(0);
      void audioRef.current?.play();
      return;
    }
    if (autoAdvanceRef.current) {
      const list = catalogueRef.current.surahs;
      const idx = list.findIndex((s) => s.number === currentSurahRef.current.number);
      const isLast = idx === list.length - 1;
      if (isLast && mode === 'none') {
        setIsPlaying(false);
        return;
      }
      const nextIdx = (idx + 1) % list.length;
      void selectSurah(list[nextIdx].number, true);
    } else {
      setIsPlaying(false);
    }
  }, [seek, selectSurah]);

  const value: AudioPlayerContextValue = {
    catalogue,
    isLoadingCatalogue,
    catalogueError,
    refreshCatalogue,
    applyCatalogueUpdate,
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
    selectSurah,
    togglePlayPause,
    play,
    pause,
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
    offlineMap,
    downloadingSurahs,
    totalOfflineBytes,
    downloadForOffline,
    removeOfflineCopy,
    clearAllOffline,
    downloadAllUploadedOffline,
    refreshOfflineList,
    reloadCurrentTrackSource,
  };

  return (
    <AudioPlayerContext.Provider value={value}>
      {/* Single persistent HTML5 audio element mounted at root for uninterrupted background & cross-screen playback */}
      <audio
        ref={audioRef}
        preload="metadata"
        playsInline
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onPlaying={() => {
          setIsBuffering(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        onError={() => {
          setIsBuffering(false);
          setIsPlaying(false);
          setPlayerError('Could not load audio stream. Try downloading offline or uploading an MP4A / M4A file.');
        }}
      />
      {children}
    </AudioPlayerContext.Provider>
  );
};

export function useAudioPlayer() {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) throw new Error('useAudioPlayer must be used inside AudioPlayerProvider');
  return ctx;
}
