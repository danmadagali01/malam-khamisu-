import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import {
  AUDIO_DIR,
  assignUploadedAudio,
  getCatalogueResponse,
  getSurahCatalogueItem,
  localDiskAdapter,
  resetSurahToPlaceholder,
  updateReciterMeta,
} from './server/catalogueStore.ts';
import { getPlaceholderWavBuffer } from './server/placeholderAudio.ts';
import { getSurahByNumber } from './shared/juzuAmma.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

localDiskAdapter.ensureReady();

const app = express();
app.use(express.json({ limit: '2mb' }));

// CORS headers on API routes so a future native Android app or staging web client can connect cleanly
app.use('/api', (_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range, Authorization');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length');
  next();
});
app.options('/api/*', (_req, res) => {
  res.status(204).end();
});

const allowedAudioExtensions = new Set(['.mp4a', '.m4a', '.mp4', '.mp3', '.wav', '.ogg', '.aac']);

function inferAudioMimeType(fileName: string, reportedMime?: string): string {
  const ext = path.extname(fileName || '').toLowerCase();
  if (ext === '.mp4a' || ext === '.m4a' || ext === '.mp4') return 'audio/mp4';
  if (ext === '.aac') return 'audio/aac';
  if (ext === '.ogg') return 'audio/ogg';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.mp3') return 'audio/mpeg';
  if (reportedMime && reportedMime.startsWith('audio/') && reportedMime !== 'application/octet-stream') {
    return reportedMime;
  }
  return 'audio/mp4';
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      localDiskAdapter.ensureReady();
      cb(null, AUDIO_DIR);
    },
    filename: (req, file, cb) => {
      const surahNumber = Number(req.params.surahNumber);
      const ext = path.extname(file.originalname || '.m4a').toLowerCase();
      const safeExt = allowedAudioExtensions.has(ext) ? ext : '.m4a';
      const padded = String(surahNumber).padStart(3, '0');
      cb(null, `surah_${padded}_${Date.now()}${safeExt}`);
    },
  }),
  limits: {
    fileSize: 150 * 1024 * 1024, // 150 MB per Surah audio file max
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isAudioMime = (file.mimetype || '').startsWith('audio/') || file.mimetype === 'video/mp4';
    if (isAudioMime || allowedAudioExtensions.has(ext) || file.mimetype === 'application/octet-stream') {
      cb(null, true);
    } else {
      cb(new Error('Only audio files (MP4A, M4A, MP4, MP3, WAV, OGG, AAC) are accepted.'));
    }
  },
});

function parseSurahNumber(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 78 || num > 114) return null;
  return num;
}

function streamBufferWithRanges(
  req: Request,
  res: Response,
  buffer: Buffer,
  contentType: string,
  downloadFileName?: string
) {
  const total = buffer.length;
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Audio-Source', 'placeholder');
  if (downloadFileName) {
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFileName}"`);
  }

  const range = req.headers.range;
  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? parseInt(match[2], 10) : total - 1;
      if (start >= total || end >= total || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunk = buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', chunk.length);
      res.end(chunk);
      return;
    }
  }

  res.setHeader('Content-Length', total);
  res.end(buffer);
}

function streamFileWithRanges(
  req: Request,
  res: Response,
  filePath: string,
  contentType: string,
  downloadFileName?: string
) {
  const stat = fs.statSync(filePath);
  const total = stat.size;
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Audio-Source', 'uploaded');
  if (downloadFileName) {
    res.setHeader('Content-Disposition', `attachment; filename="${downloadFileName}"`);
  }

  const range = req.headers.range;
  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? parseInt(match[2], 10) : total - 1;
      if (start >= total || end >= total || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', end - start + 1);
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }
  }

  res.setHeader('Content-Length', total);
  fs.createReadStream(filePath).pipe(res);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'malam-khamisu-juzu-amma' });
});

// Full catalogue JSON (consumed by Web & future native Android client)
app.get('/api/catalogue', (_req, res) => {
  res.json(getCatalogueResponse());
});

// Update reciter / deployment metadata
app.patch('/api/catalogue/reciter', (req, res) => {
  const { name, editionNote, publicBaseUrl } = req.body || {};
  const reciter = updateReciterMeta({ name, editionNote, publicBaseUrl });
  res.json({ reciter, catalogue: getCatalogueResponse() });
});

// Single Surah lookup
app.get('/api/surahs/:surahNumber', (req, res) => {
  const surahNumber = parseSurahNumber(req.params.surahNumber);
  if (!surahNumber) {
    res.status(400).json({ error: 'Surah number must be between 78 and 114 (Juz’u Amma).' });
    return;
  }
  const item = getSurahCatalogueItem(surahNumber);
  if (!item) {
    res.status(404).json({ error: 'Surah not found.' });
    return;
  }
  res.json(item);
});

// Audio streaming endpoint (supports HTTP 206 byte ranges for Web, iOS Safari & Android Media3/ExoPlayer)
app.get('/api/audio/:surahNumber', (req, res) => {
  const surahNumber = parseSurahNumber(req.params.surahNumber);
  if (!surahNumber) {
    res.status(400).json({ error: 'Invalid Surah number. Range is 78–114.' });
    return;
  }
  const item = getSurahCatalogueItem(surahNumber);
  if (!item) {
    res.status(404).json({ error: 'Surah not found.' });
    return;
  }

  if (item.audio.source === 'uploaded' && item.audio.storedFileName) {
    const filePath = localDiskAdapter.getAudioFilePath(item.audio.storedFileName);
    if (filePath) {
      streamFileWithRanges(req, res, filePath, item.audio.mimeType || 'audio/mpeg');
      return;
    }
  }

  const wav = getPlaceholderWavBuffer(surahNumber);
  streamBufferWithRanges(req, res, wav, 'audio/wav');
});

// Download endpoint with attachment header
app.get('/api/audio/:surahNumber/download', (req, res) => {
  const surahNumber = parseSurahNumber(req.params.surahNumber);
  if (!surahNumber) {
    res.status(400).json({ error: 'Invalid Surah number. Range is 78–114.' });
    return;
  }
  const item = getSurahCatalogueItem(surahNumber);
  if (!item) {
    res.status(404).json({ error: 'Surah not found.' });
    return;
  }

  if (item.audio.source === 'uploaded' && item.audio.storedFileName) {
    const filePath = localDiskAdapter.getAudioFilePath(item.audio.storedFileName);
    if (filePath) {
      const ext = path.extname(item.audio.storedFileName) || '.m4a';
      const downloadName = item.suggestedFileName.replace(/\.(mp4a|m4a|mp3)$/i, ext);
      streamFileWithRanges(req, res, filePath, item.audio.mimeType || inferAudioMimeType(filePath), downloadName);
      return;
    }
  }

  const wav = getPlaceholderWavBuffer(surahNumber);
  const downloadName = item.suggestedFileName.replace(/\.(mp4a|m4a|mp3)$/i, '_placeholder.wav');
  streamBufferWithRanges(req, res, wav, 'audio/wav', downloadName);
});

// Upload & assign an MP3 file to a specific Surah
app.post('/api/audio/:surahNumber', (req, res) => {
  const surahNumber = parseSurahNumber(req.params.surahNumber);
  if (!surahNumber) {
    res.status(400).json({ error: 'Surah number must be between 78 and 114.' });
    return;
  }
  if (!getSurahByNumber(surahNumber)) {
    res.status(404).json({ error: 'Surah not found in Juz’u Amma.' });
    return;
  }

  upload.single('file')(req, res, async (err) => {
    if (err) {
      res.status(400).json({ error: err.message || 'Upload failed.' });
      return;
    }
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No audio file received.' });
      return;
    }

    try {
      const durationRaw = Number(req.body?.durationSeconds);
      const notes = typeof req.body?.notes === 'string' ? req.body.notes.slice(0, 300) : undefined;
      const mimeType = inferAudioMimeType(file.originalname, file.mimetype);

      const updated = await assignUploadedAudio({
        surahNumber,
        storedFileName: file.filename,
        originalFileName: path.basename(file.originalname),
        mimeType,
        sizeBytes: file.size,
        durationSeconds: Number.isFinite(durationRaw) && durationRaw > 0 ? durationRaw : undefined,
        notes,
      });

      res.status(201).json({
        surah: updated,
        catalogue: getCatalogueResponse(),
      });
    } catch (error) {
      // Cleanup orphan file if metadata save failed
      try {
        localDiskAdapter.deleteAudioFile(file.filename);
      } catch {
        // ignore cleanup error
      }
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to save uploaded recording.',
      });
    }
  });
});

// Remove uploaded MP3 and revert slot to placeholder
app.delete('/api/audio/:surahNumber', (req, res) => {
  const surahNumber = parseSurahNumber(req.params.surahNumber);
  if (!surahNumber) {
    res.status(400).json({ error: 'Surah number must be between 78 and 114.' });
    return;
  }
  try {
    const surah = resetSurahToPlaceholder(surahNumber);
    res.json({ surah, catalogue: getCatalogueResponse() });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to remove audio recording.',
    });
  }
});

// Export standalone catalogue.json for backup or Android asset bundling
app.get('/api/catalogue/export', (_req, res) => {
  const cat = getCatalogueResponse();
  res.setHeader('Content-Disposition', 'attachment; filename="malam-khamisu-juzu-amma-catalogue.json"');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.send(JSON.stringify(cat, null, 2));
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const srcAssets = path.resolve(distDir, 'src/assets');
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Malam Khamisu – Juz'u Amma server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
