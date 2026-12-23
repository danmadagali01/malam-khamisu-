import { getSurahByNumber } from '../shared/juzuAmma.ts';

const SAMPLE_RATE = 16000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

// Cache generated buffers briefly (small: ~300-600 KB each)
const bufferCache = new Map<number, Buffer>();

// Subtle pentatonic root frequencies for calm, respectful placeholder cue tones
const ROOT_FREQS = [196.0, 220.0, 246.94, 261.63, 293.66, 329.63];

/**
 * Generates a gentle, low-volume ambient placeholder WAV cue tone for a Surah slot
 * that does not yet have an uploaded Malam Khamisu MP3 recording.
 *
 * Intentionally NOT a substitute Quran recitation or unrelated reciter.
 * Supports full HTTP 206 byte-range seeking so all player controls work out of the box.
 */
export function getPlaceholderWavBuffer(surahNumber: number): Buffer {
  const cached = bufferCache.get(surahNumber);
  if (cached) return cached;

  const surah = getSurahByNumber(surahNumber);
  const durationSec = surah ? surah.defaultPlaceholderSeconds : 12;
  const totalSamples = SAMPLE_RATE * durationSec;
  const dataSize = totalSamples * CHANNELS * (BITS_PER_SAMPLE / 8);

  const buf = Buffer.alloc(44 + dataSize);

  // RIFF / WAVE header
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(CHANNELS, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8), 28);
  buf.writeUInt16LE(CHANNELS * (BITS_PER_SAMPLE / 8), 32);
  buf.writeUInt16LE(BITS_PER_SAMPLE, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  const baseFreq = ROOT_FREQS[(surahNumber - 78) % ROOT_FREQS.length];
  const fifthFreq = baseFreq * 1.5;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;

    // Soft rhythmic swell every 4 seconds so the listener feels real audio progress
    const cyclePos = t % 4.0;
    const chimeEnv = Math.exp(-cyclePos * 1.35) * (1 - Math.exp(-cyclePos * 45));

    // Gentle fade-in / fade-out across entire placeholder track
    const fadeIn = Math.min(1, t / 0.4);
    const fadeOut = Math.min(1, (durationSec - t) / 0.8);
    const globalEnv = fadeIn * fadeOut;

    const drone =
      Math.sin(2 * Math.PI * baseFreq * 0.5 * t) * 0.08 +
      Math.sin(2 * Math.PI * baseFreq * t) * 0.05;
    const chime =
      Math.sin(2 * Math.PI * baseFreq * t) * 0.09 +
      Math.sin(2 * Math.PI * fifthFreq * t) * 0.04;

    const sample = Math.max(-1, Math.min(1, (drone + chime * chimeEnv) * globalEnv));
    buf.writeInt16LE(Math.round(sample * 32767 * 0.55), 44 + i * 2);
  }

  // Keep memory bounded
  if (bufferCache.size > 16) {
    const oldestKey = bufferCache.keys().next().value;
    if (oldestKey !== undefined) bufferCache.delete(oldestKey);
  }
  bufferCache.set(surahNumber, buf);
  return buf;
}
