import React, { useState } from 'react';
import { Check, Copy, Download, Save } from 'lucide-react';
import { type CatalogueResponse } from '../../shared/juzuAmma.ts';
import { useAudioPlayer } from '../context/AudioPlayerContext.tsx';

const ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/catalogue',
    purpose: 'Full Juz’u Amma manifest with reciter metadata, stats, and all 37 Surah entries.',
  },
  {
    method: 'GET',
    path: '/api/surahs/:number',
    purpose: 'Single Surah metadata and audio streaming record (78–114).',
  },
  {
    method: 'GET',
    path: '/api/audio/:number',
    purpose: 'Streams MP4A / M4A (or MP3) audio with HTTP 206 byte-range support for Web, Safari, and Android Media3.',
  },
  {
    method: 'GET',
    path: '/api/audio/:number/download',
    purpose: 'Download endpoint with Content-Disposition attachment headers for offline caching.',
  },
  {
    method: 'POST',
    path: '/api/audio/:number',
    purpose: 'Multipart MP4A / M4A audio upload assigning a recording to a Surah slot and computing SHA-256.',
  },
  {
    method: 'DELETE',
    path: '/api/audio/:number',
    purpose: 'Removes the assigned audio file and reverts the Surah slot to placeholder.',
  },
];

export const ArchitectureView: React.FC = () => {
  const { catalogue, applyCatalogueUpdate } = useAudioPlayer();
  const [baseUrlInput, setBaseUrlInput] = useState(
    catalogue.reciter.publicBaseUrl || window.location.origin
  );
  const [editionNote, setEditionNote] = useState(catalogue.reciter.editionNote);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const normalizedBase = baseUrlInput.trim().replace(/\/+$/, '') || window.location.origin;

  const kotlinSnippet = `// Retrofit + Media3 (ExoPlayer) client sketch for future native Android app
interface JuzuAmmaApi {
    @GET("/api/catalogue")
    suspend fun getCatalogue(): CatalogueResponse
}

fun buildMediaItem(surah: SurahCatalogueItem, baseUrl: String): MediaItem {
    val uri = Uri.parse("$baseUrl\${surah.audio.streamUrl}")
    val metadata = MediaMetadata.Builder()
        .setTitle("\${surah.number}. \${surah.transliteration}")
        .setArtist("Malam Khamisu")
        .setAlbumTitle("Juz'u Amma")
        .build()
    return MediaItem.Builder()
        .setUri(uri)
        .setMediaId(surah.number.toString())
        .setMediaMetadata(metadata)
        .build()
}
// Target base URL: ${normalizedBase}`;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch('/api/catalogue/reciter', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publicBaseUrl: normalizedBase,
          editionNote,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { catalogue: CatalogueResponse };
      applyCatalogueUpdate(data.catalogue);
      setSaveMessage('Shared catalogue metadata saved.');
    } catch {
      setSaveMessage('Could not update metadata. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-wider text-[#E8C96B]">
            Shared Backend Architecture
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F5F1E6] sm:text-4xl">
            Android &amp; Audio Storage API
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A9B8B0]">
            Both this web application and your future native Android app can share this exact REST catalogue and HTTP 206 byte-range audio streaming contract. No paid cloud services are enabled.
          </p>
        </div>

        <a
          href="/api/catalogue/export"
          download="malam-khamisu-juzu-amma-catalogue.json"
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#05130E] hover:bg-[#E8C96B]"
        >
          <Download className="h-4 w-4" />
          <span>Export catalogue.json</span>
        </a>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* REST Endpoint Reference */}
        <section className="overflow-hidden rounded-2xl border border-[#D4AF37]/16 bg-[#081912]/90 lg:col-span-7">
          <div className="border-b border-[#D4AF37]/14 px-5 py-4">
            <h2 className="font-display text-2xl font-semibold text-[#F5F1E6]">
              REST Endpoints
            </h2>
            <p className="text-xs text-[#A9B8B0]">
              CORS-enabled with byte-range seeking for browser HTML5 Audio and Android ExoPlayer.
            </p>
          </div>
          <div className="divide-y divide-[#D4AF37]/10">
            {ENDPOINTS.map((ep) => (
              <div key={`${ep.method}-${ep.path}`} className="px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#E8C96B]">
                    {ep.method}
                  </span>
                  <code className="font-mono text-xs text-[#F5F1E6]">{ep.path}</code>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#A9B8B0]">{ep.purpose}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Deployment Settings */}
        <section className="rounded-2xl border border-[#D4AF37]/16 bg-[#0A1E16] p-5 lg:col-span-5">
          <h2 className="font-display text-2xl font-semibold text-[#F5F1E6]">
            Catalogue Configuration
          </h2>
          <p className="mt-1 text-xs text-[#A9B8B0]">
            Prepare your production base URL for when you migrate local storage to Cloudflare R2, AWS S3, or Firebase Storage.
          </p>

          <form onSubmit={(e) => void handleSaveMeta(e)} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="android-base-url"
                className="block text-xs font-medium text-[#E2D9C4]"
              >
                Public API Base URL
              </label>
              <input
                id="android-base-url"
                type="url"
                value={baseUrlInput}
                onChange={(e) => setBaseUrlInput(e.target.value)}
                placeholder="https://audio.yourdomain.com"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4AF37]/25 bg-[#05130E] px-3 font-mono text-xs text-[#F5F1E6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="edition-note"
                className="block text-xs font-medium text-[#E2D9C4]"
              >
                Recording Edition Note
              </label>
              <textarea
                id="edition-note"
                rows={3}
                value={editionNote}
                onChange={(e) => setEditionNote(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/25 bg-[#05130E] p-3 text-xs leading-relaxed text-[#F5F1E6] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#05130E] hover:bg-[#E8C96B] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving…' : 'Save Metadata'}</span>
              </button>
              {saveMessage && <span className="text-xs text-[#E8C96B]">{saveMessage}</span>}
            </div>
          </form>

          <div className="mt-6 border-t border-[#D4AF37]/14 pt-4 text-xs leading-relaxed text-[#A9B8B0]">
            <p className="font-medium text-[#E2D9C4]">Storage Adapter Ready</p>
            <p className="mt-1">
              Audio currently persists locally inside <code className="font-mono text-[#E2D9C4]">storage/audio/</code> with zero external cost or API keys. The backend exposes a pluggable <code className="font-mono text-[#E2D9C4]">AudioStorageAdapter</code> so object storage can be attached later only when you request it.
            </p>
          </div>
        </section>
      </div>

      {/* Copyable Kotlin Client Snippet */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-[#D4AF37]/16 bg-[#081912]">
        <div className="flex items-center justify-between border-b border-[#D4AF37]/14 px-5 py-3.5">
          <h2 className="font-display text-xl font-semibold text-[#F5F1E6]">
            Native Android Media3 Integration Example
          </h2>
          <button
            type="button"
            onClick={() => void copyText('kotlin', kotlinSnippet)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 px-3 text-xs font-medium text-[#E8C96B] hover:bg-[#D4AF37]/12"
          >
            {copiedId === 'kotlin' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
        <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[#D8E1DC]">
          <code>{kotlinSnippet}</code>
        </pre>
      </section>

      {/* Live Catalogue Sample Preview */}
      <section className="mt-6 overflow-hidden rounded-2xl border border-[#D4AF37]/16 bg-[#081912]">
        <div className="flex items-center justify-between border-b border-[#D4AF37]/14 px-5 py-3.5">
          <h2 className="font-display text-xl font-semibold text-[#F5F1E6]">
            Live Catalogue Sample (Surah 78 &amp; 114)
          </h2>
          <button
            type="button"
            onClick={() =>
              void copyText(
                'json',
                JSON.stringify(
                  {
                    reciter: catalogue.reciter,
                    stats: catalogue.stats,
                    sampleSurahs: [catalogue.surahs[0], catalogue.surahs[catalogue.surahs.length - 1]],
                  },
                  null,
                  2
                )
              )
            }
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 px-3 text-xs font-medium text-[#E8C96B] hover:bg-[#D4AF37]/12"
          >
            {copiedId === 'json' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy JSON</span>
              </>
            )}
          </button>
        </div>
        <pre className="max-h-80 overflow-auto p-5 font-mono text-xs leading-relaxed text-[#C4D0C9]">
          <code>
            {JSON.stringify(
              {
                reciter: catalogue.reciter,
                stats: catalogue.stats,
                sampleSurahs: [catalogue.surahs[0], catalogue.surahs[catalogue.surahs.length - 1]],
              },
              null,
              2
            )}
          </code>
        </pre>
      </section>
    </div>
  );
};
