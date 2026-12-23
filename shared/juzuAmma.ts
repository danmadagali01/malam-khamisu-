export interface SurahDefinition {
  number: number;
  arabicName: string;
  transliteration: string;
  englishMeaning: string;
  ayahCount: number;
  revelationPlace: 'Makki' | 'Madani';
  hizb: 59 | 60;
  suggestedFileName: string;
  defaultPlaceholderSeconds: number;
}

export interface AudioEntry {
  surahNumber: number;
  source: 'uploaded' | 'placeholder';
  originalFileName: string | null;
  storedFileName: string | null;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number;
  uploadedAt: string | null;
  sha256: string | null;
  streamUrl: string;
  downloadUrl: string;
  notes: string;
}

export interface SurahCatalogueItem extends SurahDefinition {
  audio: AudioEntry;
}

export interface ReciterMeta {
  name: string;
  title: string;
  collection: string;
  arabicCollection: string;
  juzNumber: number;
  hizbRange: string;
  surahRange: string;
  totalSurahs: number;
  editionNote: string;
  storageBackend: 'local-disk' | 'object-storage';
  publicBaseUrl: string;
}

export interface CatalogueResponse {
  schemaVersion: string;
  updatedAt: string;
  reciter: ReciterMeta;
  stats: {
    totalSurahs: number;
    uploadedCount: number;
    placeholderCount: number;
    totalUploadedBytes: number;
    totalDurationSeconds: number;
  };
  surahs: SurahCatalogueItem[];
}

export const DEFAULT_RECITER_META: ReciterMeta = {
  name: 'Malam Khamisu',
  title: "Malam Khamisu – Juz'u Amma",
  collection: "Juz'u Amma",
  arabicCollection: 'جُزْءُ عَمَّ',
  juzNumber: 30,
  hizbRange: '59–60',
  surahRange: '78–114',
  totalSurahs: 37,
  editionNote: 'Personal archival MP4A / M4A collection awaiting upload of original Malam Khamisu recordings.',
  storageBackend: 'local-disk',
  publicBaseUrl: '',
};

/**
 * Complete authoritative list of all 37 Surahs in Juz'u Amma (30th Juz).
 * Standard Hafs Madani Mushaf Hizb boundary:
 *   Hizb 59: Surahs 78 (An-Naba) to 86 (At-Tariq) — 9 Surahs
 *   Hizb 60: Surahs 87 (Al-A'la) to 114 (An-Nas) — 28 Surahs
 */
export const JUZU_AMMA_SURAHS: SurahDefinition[] = [
  { number: 78, arabicName: 'النَّبَأ', transliteration: 'An-Naba', englishMeaning: 'The Tidings', ayahCount: 40, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '078_An-Naba.mp4a', defaultPlaceholderSeconds: 18 },
  { number: 79, arabicName: 'النَّازِعَات', transliteration: "An-Nazi'at", englishMeaning: 'Those Who Drag Forth', ayahCount: 46, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '079_An-Naziat.mp4a', defaultPlaceholderSeconds: 18 },
  { number: 80, arabicName: 'عَبَسَ', transliteration: 'Abasa', englishMeaning: 'He Frowned', ayahCount: 42, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '080_Abasa.mp4a', defaultPlaceholderSeconds: 16 },
  { number: 81, arabicName: 'التَّكْوِير', transliteration: 'At-Takwir', englishMeaning: 'The Overthrowing', ayahCount: 29, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '081_At-Takwir.mp4a', defaultPlaceholderSeconds: 16 },
  { number: 82, arabicName: 'الْإِنْفِطَار', transliteration: 'Al-Infitar', englishMeaning: 'The Cleaving', ayahCount: 19, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '082_Al-Infitar.mp4a', defaultPlaceholderSeconds: 14 },
  { number: 83, arabicName: 'الْمُطَفِّفِين', transliteration: 'Al-Mutaffifin', englishMeaning: 'The Defrauding', ayahCount: 36, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '083_Al-Mutaffifin.mp4a', defaultPlaceholderSeconds: 18 },
  { number: 84, arabicName: 'الْإِنْشِقَاق', transliteration: 'Al-Inshiqaq', englishMeaning: 'The Sundering', ayahCount: 25, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '084_Al-Inshiqaq.mp4a', defaultPlaceholderSeconds: 16 },
  { number: 85, arabicName: 'الْبُرُوج', transliteration: 'Al-Buruj', englishMeaning: 'The Mansions of the Stars', ayahCount: 22, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '085_Al-Buruj.mp4a', defaultPlaceholderSeconds: 16 },
  { number: 86, arabicName: 'الطَّارِق', transliteration: 'At-Tariq', englishMeaning: 'The Nightcomer', ayahCount: 17, revelationPlace: 'Makki', hizb: 59, suggestedFileName: '086_At-Tariq.mp4a', defaultPlaceholderSeconds: 14 },
  { number: 87, arabicName: 'الْأَعْلَى', transliteration: "Al-A'la", englishMeaning: 'The Most High', ayahCount: 19, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '087_Al-Ala.mp4a', defaultPlaceholderSeconds: 14 },
  { number: 88, arabicName: 'الْغَاشِيَة', transliteration: 'Al-Ghashiyah', englishMeaning: 'The Overwhelming', ayahCount: 26, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '088_Al-Ghashiyah.mp4a', defaultPlaceholderSeconds: 16 },
  { number: 89, arabicName: 'الْفَجْر', transliteration: 'Al-Fajr', englishMeaning: 'The Dawn', ayahCount: 30, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '089_Al-Fajr.mp4a', defaultPlaceholderSeconds: 18 },
  { number: 90, arabicName: 'الْبَلَد', transliteration: 'Al-Balad', englishMeaning: 'The City', ayahCount: 20, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '090_Al-Balad.mp4a', defaultPlaceholderSeconds: 14 },
  { number: 91, arabicName: 'الشَّمْس', transliteration: 'Ash-Shams', englishMeaning: 'The Sun', ayahCount: 15, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '091_Ash-Shams.mp4a', defaultPlaceholderSeconds: 14 },
  { number: 92, arabicName: 'اللَّيْل', transliteration: 'Al-Layl', englishMeaning: 'The Night', ayahCount: 21, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '092_Al-Layl.mp4a', defaultPlaceholderSeconds: 14 },
  { number: 93, arabicName: 'الضُّحَى', transliteration: 'Ad-Duha', englishMeaning: 'The Morning Hours', ayahCount: 11, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '093_Ad-Duha.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 94, arabicName: 'الشَّرْح', transliteration: 'Ash-Sharh', englishMeaning: 'The Relief', ayahCount: 8, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '094_Ash-Sharh.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 95, arabicName: 'التِّين', transliteration: 'At-Tin', englishMeaning: 'The Fig', ayahCount: 8, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '095_At-Tin.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 96, arabicName: 'الْعَلَق', transliteration: "Al-'Alaq", englishMeaning: 'The Clot', ayahCount: 19, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '096_Al-Alaq.mp4a', defaultPlaceholderSeconds: 14 },
  { number: 97, arabicName: 'الْقَدْر', transliteration: 'Al-Qadr', englishMeaning: 'The Power', ayahCount: 5, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '097_Al-Qadr.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 98, arabicName: 'الْبَيِّنَة', transliteration: 'Al-Bayyinah', englishMeaning: 'The Clear Proof', ayahCount: 8, revelationPlace: 'Madani', hizb: 60, suggestedFileName: '098_Al-Bayyinah.mp4a', defaultPlaceholderSeconds: 16 },
  { number: 99, arabicName: 'الزَّلْزَلَة', transliteration: 'Az-Zalzalah', englishMeaning: 'The Earthquake', ayahCount: 8, revelationPlace: 'Madani', hizb: 60, suggestedFileName: '099_Az-Zalzalah.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 100, arabicName: 'الْعَادِيَات', transliteration: "Al-'Adiyat", englishMeaning: 'The Coursers', ayahCount: 11, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '100_Al-Adiyat.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 101, arabicName: 'الْقَارِعَة', transliteration: "Al-Qari'ah", englishMeaning: 'The Calamity', ayahCount: 11, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '101_Al-Qariah.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 102, arabicName: 'التَّكَاثُر', transliteration: 'At-Takathur', englishMeaning: 'The Rivalry', ayahCount: 8, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '102_At-Takathur.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 103, arabicName: 'الْعَصْر', transliteration: "Al-'Asr", englishMeaning: 'The Declining Day', ayahCount: 3, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '103_Al-Asr.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 104, arabicName: 'الْهُمَزَة', transliteration: 'Al-Humazah', englishMeaning: 'The Traducer', ayahCount: 9, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '104_Al-Humazah.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 105, arabicName: 'الْفِيل', transliteration: 'Al-Fil', englishMeaning: 'The Elephant', ayahCount: 5, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '105_Al-Fil.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 106, arabicName: 'قُرَيْش', transliteration: 'Quraysh', englishMeaning: 'Quraysh', ayahCount: 4, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '106_Quraysh.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 107, arabicName: 'الْمَاعُون', transliteration: "Al-Ma'un", englishMeaning: 'The Small Kindnesses', ayahCount: 7, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '107_Al-Maun.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 108, arabicName: 'الْكَوْثَر', transliteration: 'Al-Kawthar', englishMeaning: 'The Abundance', ayahCount: 3, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '108_Al-Kawthar.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 109, arabicName: 'الْكَافِرُون', transliteration: 'Al-Kafirun', englishMeaning: 'The Disbelievers', ayahCount: 6, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '109_Al-Kafirun.mp4a', defaultPlaceholderSeconds: 12 },
  { number: 110, arabicName: 'النَّصْر', transliteration: 'An-Nasr', englishMeaning: 'The Divine Support', ayahCount: 3, revelationPlace: 'Madani', hizb: 60, suggestedFileName: '110_An-Nasr.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 111, arabicName: 'الْمَسَد', transliteration: 'Al-Masad', englishMeaning: 'The Palm Fiber', ayahCount: 5, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '111_Al-Masad.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 112, arabicName: 'الْإِخْلَاص', transliteration: 'Al-Ikhlas', englishMeaning: 'The Sincerity', ayahCount: 4, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '112_Al-Ikhlas.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 113, arabicName: 'الْفَلَق', transliteration: 'Al-Falaq', englishMeaning: 'The Daybreak', ayahCount: 5, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '113_Al-Falaq.mp4a', defaultPlaceholderSeconds: 10 },
  { number: 114, arabicName: 'النَّاس', transliteration: 'An-Nas', englishMeaning: 'Mankind', ayahCount: 6, revelationPlace: 'Makki', hizb: 60, suggestedFileName: '114_An-Nas.mp4a', defaultPlaceholderSeconds: 10 },
];

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins % 60).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i++;
  }
  return `${val >= 10 || i === 0 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}

/**
 * Attempts to match an uploaded filename (e.g., "078_an_naba.mp3", "surah-112.mp3", "al-ikhlas.mp3")
 * to its corresponding Surah number (78..114) inside Juz'u Amma.
 */
export function detectSurahNumberFromFilename(filename: string): number | null {
  const base = filename.replace(/\.[^/.]+$/, '').toLowerCase();
  // Match explicit Surah number between 78 and 114
  const numMatches = base.match(/\d{2,3}/g);
  if (numMatches) {
    for (const token of numMatches) {
      const n = parseInt(token, 10);
      if (n >= 78 && n <= 114) return n;
    }
  }
  // Fallback: normalize letters and match transliteration
  const normalized = base.replace(/[^a-z]/g, '');
  for (const s of JUZU_AMMA_SURAHS) {
    const target = s.transliteration.toLowerCase().replace(/[^a-z]/g, '');
    const stripped = target.replace(/^(an|al|at|as|ash|ad|az)/, '');
    if (normalized.includes(target) || (stripped.length >= 4 && normalized.includes(stripped))) {
      return s.number;
    }
  }
  return null;
}

export function getSurahByNumber(num: number): SurahDefinition | undefined {
  return JUZU_AMMA_SURAHS.find((s) => s.number === num);
}
