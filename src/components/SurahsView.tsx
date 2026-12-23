import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  LayoutGrid,
  List,
  Loader2,
  Pause,
  Play,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { type SurahCatalogueItem, formatDuration } from '../../shared/juzuAmma.ts';
import { useAudioPlayer } from '../context/AudioPlayerContext.tsx';
import { HERO_ARCH_IMAGE } from '../lib/assets.ts';
import { OrnamentDivider, ResilientArtwork, SurahStarBadge } from './GeometricMark.tsx';

type FilterMode = 'all' | 'hizb59' | 'hizb60' | 'uploaded' | 'offline';
type LayoutMode = 'list' | 'grid';

interface SurahsViewProps {
  onOpenPlayer: () => void;
  onOpenManager: (preselectSurah?: number) => void;
}

export const SurahsView: React.FC<SurahsViewProps> = ({
  onOpenPlayer,
  onOpenManager,
}) => {
  const {
    catalogue,
    currentSurah,
    isPlaying,
    offlineMap,
    downloadingSurahs,
    selectSurah,
    togglePlayPause,
    downloadForOffline,
    removeOfflineCopy,
  } = useAudioPlayer();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('list');

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogue.surahs.filter((s) => {
      if (filterMode === 'hizb59' && s.hizb !== 59) return false;
      if (filterMode === 'hizb60' && s.hizb !== 60) return false;
      if (filterMode === 'uploaded' && s.audio.source !== 'uploaded') return false;
      if (filterMode === 'offline' && !offlineMap[s.number]) return false;

      if (!q) return true;
      return (
        String(s.number).includes(q) ||
        s.transliteration.toLowerCase().includes(q) ||
        s.englishMeaning.toLowerCase().includes(q) ||
        s.arabicName.includes(searchQuery.trim()) ||
        s.revelationPlace.toLowerCase().includes(q)
      );
    });
  }, [catalogue.surahs, filterMode, offlineMap, searchQuery]);

  const hizb59List = useMemo(
    () => filteredSurahs.filter((s) => s.hizb === 59),
    [filteredSurahs]
  );
  const hizb60List = useMemo(
    () => filteredSurahs.filter((s) => s.hizb === 60),
    [filteredSurahs]
  );

  const handleSurahPlayClick = async (surah: SurahCatalogueItem) => {
    if (currentSurah.number === surah.number) {
      await togglePlayPause();
    } else {
      await selectSurah(surah.number, true);
    }
  };

  const offlineCount = Object.keys(offlineMap).length;

  const renderRow = (surah: SurahCatalogueItem) => {
    const isCurrent = currentSurah.number === surah.number;
    const isCurrentPlaying = isCurrent && isPlaying;
    const isOffline = !!offlineMap[surah.number];
    const isDownloading = !!downloadingSurahs[surah.number];
    const isUploaded = surah.audio.source === 'uploaded';

    if (layoutMode === 'grid') {
      return (
        <div
          key={surah.number}
          className={`group flex flex-col justify-between rounded-2xl border p-5 transition-colors duration-150 ${
            isCurrent
              ? 'border-[#D4AF37]/55 bg-[#0E291F]'
              : 'border-[#D4AF37]/14 bg-[#0A1E16]/85 hover:border-[#D4AF37]/35 hover:bg-[#0D251C]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <SurahStarBadge number={surah.number} active={isCurrent} size="sm" />
            <span
              dir="rtl"
              lang="ar"
              className="font-arabic text-2xl leading-snug text-[#E8C96B]"
            >
              {surah.arabicName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleSurahPlayClick(surah)}
            className="mt-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 rounded"
          >
            <h3 className="text-base font-semibold text-[#F5F1E6] group-hover:text-[#E8C96B] transition-colors">
              {surah.transliteration}
            </h3>
            <p className="mt-0.5 text-sm text-[#A9B8B0]">{surah.englishMeaning}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A9B8B0]/85">
              <span>{surah.ayahCount} ayahs</span>
              <span aria-hidden="true">·</span>
              <span>{surah.revelationPlace}</span>
              <span aria-hidden="true">·</span>
              <span className={isUploaded ? 'text-[#E8C96B]' : ''}>
                {isUploaded ? `Uploaded (${surah.audio.originalFileName?.split('.').pop()?.toUpperCase() || 'MP4A'})` : 'Placeholder'}
              </span>
            </div>
          </button>

          <div className="mt-4 flex items-center justify-between border-t border-[#F5F1E6]/8 pt-3">
            <span className="font-mono text-xs tabular-nums text-[#A9B8B0]">
              {formatDuration(surah.audio.durationSeconds)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  void (isOffline
                    ? removeOfflineCopy(surah.number)
                    : downloadForOffline(surah.number))
                }
                disabled={isDownloading}
                aria-label={
                  isOffline
                    ? `Remove offline copy of ${surah.transliteration}`
                    : `Save ${surah.transliteration} for offline playback`
                }
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 ${
                  isOffline
                    ? 'text-[#E8C96B] bg-[#D4AF37]/12 hover:bg-[#D4AF37]/20'
                    : 'text-[#A9B8B0] hover:bg-[#0F2A20] hover:text-[#F5F1E6]'
                }`}
              >
                {isDownloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isOffline ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleSurahPlayClick(surah)}
                aria-label={
                  isCurrentPlaying
                    ? `Pause ${surah.transliteration}`
                    : `Play ${surah.transliteration}`
                }
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96B] ${
                  isCurrentPlaying
                    ? 'bg-[#E8C96B] text-[#05130E]'
                    : 'bg-[#D4AF37]/18 text-[#E8C96B] hover:bg-[#D4AF37] hover:text-[#05130E]'
                }`}
              >
                {isCurrentPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                )}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={surah.number}
        className={`group flex min-h-[72px] items-center gap-3 border-b border-[#D4AF37]/12 px-3 py-3 transition-colors duration-150 sm:gap-5 sm:px-5 ${
          isCurrent ? 'bg-[#0D271D]' : 'hover:bg-[#0A1E16]/80'
        }`}
      >
        <button
          type="button"
          onClick={() => void handleSurahPlayClick(surah)}
          aria-label={
            isCurrentPlaying ? `Pause ${surah.transliteration}` : `Play ${surah.transliteration}`
          }
          className="relative flex shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
        >
          <SurahStarBadge number={surah.number} active={isCurrent} />
        </button>

        <button
          type="button"
          onClick={() => void handleSurahPlayClick(surah)}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 rounded py-0.5"
        >
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span
              className={`text-base font-semibold transition-colors ${
                isCurrent ? 'text-[#E8C96B]' : 'text-[#F5F1E6] group-hover:text-[#E8C96B]'
              }`}
            >
              {surah.transliteration}
            </span>
            <span className="text-xs text-[#A9B8B0] sm:text-sm">{surah.englishMeaning}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A9B8B0]">
            <span>{surah.ayahCount} ayahs</span>
            <span aria-hidden="true">·</span>
            <span>{surah.revelationPlace}</span>
            <span aria-hidden="true">·</span>
            <span className={isUploaded ? 'text-[#E8C96B]' : 'text-[#A9B8B0]/80'}>
              {isUploaded ? `Uploaded (${surah.audio.originalFileName?.split('.').pop()?.toUpperCase() || 'MP4A'})` : 'Placeholder'}
            </span>
            {isOffline && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#D4AF37]">Saved offline</span>
              </>
            )}
          </div>
        </button>

        <div
          dir="rtl"
          lang="ar"
          className="font-arabic hidden shrink-0 text-right text-2xl leading-none text-[#E8C96B] sm:block sm:min-w-[112px]"
        >
          {surah.arabicName}
        </div>

        <div className="hidden w-12 shrink-0 text-right font-mono text-xs tabular-nums text-[#A9B8B0] md:block">
          {formatDuration(surah.audio.durationSeconds)}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() =>
              void (isOffline
                ? removeOfflineCopy(surah.number)
                : downloadForOffline(surah.number))
            }
            disabled={isDownloading}
            aria-label={
              isOffline
                ? `Remove offline copy of ${surah.transliteration}`
                : `Download ${surah.transliteration} for offline playback`
            }
            title={isOffline ? 'Saved offline — tap to remove' : 'Save for offline playback'}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 ${
              isOffline
                ? 'text-[#E8C96B] hover:bg-[#D4AF37]/15'
                : 'text-[#A9B8B0] hover:bg-[#0F2A20] hover:text-[#F5F1E6]'
            }`}
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isOffline ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleSurahPlayClick(surah)}
            aria-label={
              isCurrentPlaying ? `Pause ${surah.transliteration}` : `Play ${surah.transliteration}`
            }
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96B] ${
              isCurrentPlaying
                ? 'bg-[#E8C96B] text-[#05130E]'
                : 'bg-[#D4AF37]/16 text-[#E8C96B] hover:bg-[#D4AF37] hover:text-[#05130E]'
            }`}
          >
            {isCurrentPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px] fill-current" />
            )}
          </button>
        </div>
      </div>
    );
  };

  const renderSection = (title: string, subtitle: string, items: SurahCatalogueItem[]) => {
    if (items.length === 0) return null;
    return (
      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 className="font-display text-2xl font-semibold text-[#F5F1E6]">{title}</h2>
          <span className="text-xs text-[#A9B8B0]">{subtitle}</span>
        </div>
        {layoutMode === 'list' ? (
          <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/16 bg-[#081912]/80">
            {items.map(renderRow)}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(renderRow)}
          </div>
        )}
      </section>
    );
  };

  const filters: { id: FilterMode; label: string }[] = [
    { id: 'all', label: `All (${catalogue.stats.totalSurahs})` },
    { id: 'hizb59', label: 'Hizb 59' },
    { id: 'hizb60', label: 'Hizb 60' },
    { id: 'uploaded', label: `Uploaded (${catalogue.stats.uploadedCount})` },
    { id: 'offline', label: `Offline (${offlineCount})` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      {/* Editorial Sanctuary Hero */}
      <section className="overflow-hidden rounded-3xl border border-[#D4AF37]/20 bg-[#071912]">
        <ResilientArtwork
          src={HERO_ARCH_IMAGE}
          alt="Deep emerald green Islamic sanctuary arch with subtle gold geometric latticework"
          className="min-h-[280px] sm:min-h-[320px] lg:min-h-[360px]"
          imgClassName="absolute inset-0 h-full w-full object-cover object-left"
        >
          {/* Measured scrim ensuring > 4.5:1 WCAG AA contrast across all text */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#05130E]/75 via-[#05130E]/82 to-[#05130E]/96"
          />
          <div className="relative z-10 flex h-full min-h-[280px] flex-col justify-center px-6 py-10 sm:min-h-[320px] sm:px-10 lg:ml-auto lg:min-h-[360px] lg:max-w-[58%] lg:px-12">
            <p className="text-xs font-medium tracking-wider text-[#E8C96B]">
              The 30th Juz of the Holy Quran
            </p>
            <h1 className="font-display mt-2 text-4xl font-semibold leading-[1.08] text-[#F5F1E6] [text-wrap:balance] sm:text-5xl lg:text-6xl">
              Malam Khamisu
            </h1>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="font-display text-2xl italic text-[#E8C96B] sm:text-3xl">
                Juz&apos;u Amma
              </span>
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic text-2xl text-[#E8C96B]/95 sm:text-3xl"
              >
                جُزْءُ عَمَّ
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#C4D0C9]">
              <span className="tabular-nums">37 Surahs</span>
              <span aria-hidden="true">·</span>
              <span>Hizb 59 &amp; 60</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Surahs 78–114</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {catalogue.stats.uploadedCount}/37 recordings uploaded
              </span>
              {catalogue.stats.uploadedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {formatDuration(catalogue.stats.totalDurationSeconds)} total
                  </span>
                </>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!isPlaying) {
                    void togglePlayPause();
                  }
                  onOpenPlayer();
                }}
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#05130E] transition-colors hover:bg-[#E8C96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C96B]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" />
                    <span>Open Now Playing</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                    <span>Listen to Surah {currentSurah.number}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenManager(currentSurah.number)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4AF37]/35 bg-[#05130E]/55 px-5 py-2.5 text-sm font-medium text-[#F5F1E6] transition-colors hover:border-[#D4AF37]/65 hover:bg-[#0D251C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60"
              >
                <Upload className="h-4 w-4 text-[#E8C96B]" />
                <span>Upload Audio</span>
              </button>
            </div>
          </div>
        </ResilientArtwork>
      </section>

      {/* Quiet audio source notice when placeholders are active */}
      {catalogue.stats.uploadedCount === 0 && (
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#D4AF37]/18 bg-[#0A1E16]/75 px-5 py-3.5 sm:flex-row sm:items-center">
          <p className="text-sm leading-relaxed text-[#C4D0C9]">
            Placeholder cue tones are currently loaded so every player control works immediately without substituting another reciter. Upload Malam Khamisu&apos;s own MP4A / M4A files in the Audio Manager whenever you are ready.
          </p>
          <button
            type="button"
            onClick={() => onOpenManager()}
            className="whitespace-nowrap shrink-0 self-start text-sm font-semibold text-[#E8C96B] underline decoration-[#D4AF37]/40 underline-offset-4 transition-colors hover:text-[#F5F1E6] sm:self-center"
          >
            Assign recordings
          </button>
        </div>
      )}

      {/* Search & Segmented Filter Toolbar */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A9B8B0]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, Arabic, meaning, or 78–114"
            aria-label="Search Surahs"
            className="min-h-[44px] w-full rounded-xl border border-[#D4AF37]/20 bg-[#0A1E16] pl-10 pr-9 text-sm text-[#F5F1E6] placeholder:text-[#A9B8B0]/70 transition-colors focus:border-[#D4AF37]/60 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#A9B8B0] hover:bg-[#0F2A20] hover:text-[#F5F1E6]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter Surahs"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[#D4AF37]/15 bg-[#0A1E16] p-1"
          >
            {filters.map((f) => {
              const active = filterMode === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilterMode(f.id)}
                  className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/60 ${
                    active
                      ? 'bg-[#D4AF37] text-[#05130E] font-semibold'
                      : 'text-[#A9B8B0] hover:text-[#F5F1E6]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#D4AF37]/15 bg-[#0A1E16] p-1">
            <button
              type="button"
              onClick={() => setLayoutMode('list')}
              aria-label="List layout"
              aria-pressed={layoutMode === 'list'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                layoutMode === 'list'
                  ? 'bg-[#0F2A20] text-[#E8C96B]'
                  : 'text-[#A9B8B0] hover:text-[#F5F1E6]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              aria-label="Grid layout"
              aria-pressed={layoutMode === 'grid'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                layoutMode === 'grid'
                  ? 'bg-[#0F2A20] text-[#E8C96B]'
                  : 'text-[#A9B8B0] hover:text-[#F5F1E6]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <OrnamentDivider className="mt-8" />

      {/* Surah Catalogue Output */}
      {filteredSurahs.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#D4AF37]/15 bg-[#0A1E16]/70 px-6 py-12 text-center">
          <p className="font-display text-2xl text-[#F5F1E6]">No matching Surahs found</p>
          <p className="mt-2 text-sm text-[#A9B8B0]">
            Try clearing your search term or switching back to all 37 Surahs.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setFilterMode('all');
            }}
            className="mt-5 min-h-[42px] rounded-lg bg-[#D4AF37] px-5 py-2 text-sm font-semibold text-[#05130E] hover:bg-[#E8C96B]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {renderSection(
            'Hizb 59',
            'Surahs 78–86 · An-Naba to At-Tariq',
            hizb59List
          )}
          {renderSection(
            'Hizb 60',
            "Surahs 87–114 · Al-A'la to An-Nas",
            hizb60List
          )}
        </>
      )}
    </div>
  );
};
