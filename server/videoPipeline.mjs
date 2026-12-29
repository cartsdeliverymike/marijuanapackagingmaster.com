import { execFile } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, resolve } from 'node:path';
import { promisify } from 'node:util';
import { ROOT_DIR } from './env.mjs';

const execFileAsync = promisify(execFile);

const UPLOADS_DIR = resolve(ROOT_DIR, 'public/uploads');
const OPTIMIZED_ROOT = resolve(UPLOADS_DIR, 'optimized');

let cachedProbe = null;
let warnedMissingFfmpeg = false;

const jobQueue = [];
let workerRunning = false;
let activeJobSummary = null;

function sanitizeStem(filename) {
  const base = basename(String(filename || 'video'));
  const ext = extname(base);
  const stem = ext ? base.slice(0, -ext.length) : base;
  return (
    stem
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'video'
  );
}

function getVariantPaths(filename) {
  const stem = sanitizeStem(filename);
  const dir = resolve(OPTIMIZED_ROOT, stem);
  return {
    stem,
    dir,
    manifestPath: resolve(dir, 'manifest.json'),
    webHdMp4Path: resolve(dir, 'web-hd.mp4'),
    webHdWebmPath: resolve(dir, 'web-hd.webm'),
    previewMp4Path: resolve(dir, 'preview.mp4'),
    posterWebpPath: resolve(dir, 'poster.webp'),
    urls: {
      webHdMp4: `/uploads/optimized/${stem}/web-hd.mp4`,
      webHdWebm: `/uploads/optimized/${stem}/web-hd.webm`,
      previewMp4: `/uploads/optimized/${stem}/preview.mp4`,
      posterWebp: `/uploads/optimized/${stem}/poster.webp`,
    },
  };
}

function fileSizeIfExists(filePath) {
  try {
    if (!existsSync(filePath)) return 0;
    const st = statSync(filePath);
    return st.isFile() ? st.size : 0;
  } catch {
    return 0;
  }
}

function writeManifest(manifestPath, data) {
  mkdirSync(resolve(manifestPath, '..'), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(data, null, 2), 'utf8');
}

function readManifestSafe(manifestPath) {
  try {
    if (!existsSync(manifestPath)) return null;
    return JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch {
    return null;
  }
}

export async function detectFfmpegAvailability(forceRefresh = false) {
  const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
  const ffprobePath = process.env.FFPROBE_PATH || 'ffprobe';

  if (
    process.env.VIDEO_PIPELINE_DISABLE_FFMPEG === '1' ||
    process.env.VIDEO_PIPELINE_DISABLE_FFMPEG === 'true'
  ) {
    return {
      available: false,
      version: '',
      ffmpegPath,
      ffprobePath,
      reason: 'disabled-by-env',
    };
  }

  if (cachedProbe && !forceRefresh) {
    return cachedProbe;
  }

  try {
    const { stdout } = await execFileAsync(ffmpegPath, ['-version'], {
      timeout: 5000,
      windowsHide: true,
    });
    const firstLine = String(stdout || '').split(/\r?\n/)[0]?.trim() || 'ffmpeg ready';
    cachedProbe = {
      available: true,
      version: firstLine,
      ffmpegPath,
      ffprobePath,
      reason: 'ok',
    };
  } catch (err) {
    cachedProbe = {
      available: false,
      version: '',
      ffmpegPath,
      ffprobePath,
      reason: err instanceof Error ? err.message : 'ffmpeg not found',
    };
  }

  return cachedProbe;
}

async function probeDurationSeconds(ffprobePath, filePath) {
  try {
    const { stdout } = await execFileAsync(
      ffprobePath,
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        filePath,
      ],
      { timeout: 10_000, windowsHide: true }
    );
    const num = Number(String(stdout || '').trim());
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

async function runFfmpeg(ffmpegPath, args, timeoutMs = 600_000) {
  await execFileAsync(ffmpegPath, args, {
    timeout: timeoutMs,
    maxBuffer: 10 * 1024 * 1024,
    windowsHide: true,
  });
}

async function extractPosterWebp(ffmpegPath, srcPath, outPath, durationSec) {
  const seekAt = durationSec > 0 && durationSec < 0.6 ? '0.000' : '0.500';
  const buildArgs = (ss) => [
    '-y',
    '-ss',
    ss,
    '-i',
    srcPath,
    '-vframes',
    '1',
    '-vf',
    'scale=min(1280\\,iw):-2',
    '-c:v',
    'libwebp',
    '-quality',
    '82',
    outPath,
  ];

  await runFfmpeg(ffmpegPath, buildArgs(seekAt), 60_000);
  if (fileSizeIfExists(outPath) === 0 && seekAt !== '0.000') {
    await runFfmpeg(ffmpegPath, buildArgs('0.000'), 60_000);
  }
}

async function processJob(job) {
  const { filePath, filename, originalUrl, sizeBytes } = job;
  const paths = getVariantPaths(filename);
  const probe = await detectFfmpegAvailability();

  const existingManifest = readManifestSafe(paths.manifestPath) || {
    status: 'queued',
    filename,
    originalUrl,
    originalSizeBytes: sizeBytes || fileSizeIfExists(filePath),
    queuedAt: new Date().toISOString(),
    variants: {},
  };

  if (!probe.available) {
    if (!warnedMissingFfmpeg) {
      warnedMissingFfmpeg = true;
      console.warn(
        `[MPM VideoPipeline] FFmpeg not found (${probe.reason}). Serving original uploaded video directly; run deploy/setup-ffmpeg.sh on VPS to enable instant-play optimization.`
      );
    }
    writeManifest(paths.manifestPath, {
      ...existingManifest,
      status: 'skipped_no_ffmpeg',
      completedAt: new Date().toISOString(),
      error: null,
    });
    return;
  }

  if (!existsSync(filePath)) {
    writeManifest(paths.manifestPath, {
      ...existingManifest,
      status: 'failed',
      completedAt: new Date().toISOString(),
      error: 'Original uploaded video missing on disk before transcode started.',
    });
    return;
  }

  const startedAt = new Date().toISOString();
  const manifest = {
    ...existingManifest,
    status: 'processing',
    startedAt,
    error: null,
    variants: { ...(existingManifest.variants || {}) },
  };
  writeManifest(paths.manifestPath, manifest);

  try {
    const durationSec = await probeDurationSeconds(probe.ffprobePath, filePath);

    // 1. Auto-extract 0.5s WebP Poster
    await extractPosterWebp(probe.ffmpegPath, filePath, paths.posterWebpPath, durationSec);
    const posterBytes = fileSizeIfExists(paths.posterWebpPath);
    if (posterBytes > 0) {
      manifest.variants.posterWebp = paths.urls.posterWebp;
      manifest.variants.posterWebpBytes = posterBytes;
      writeManifest(paths.manifestPath, manifest);
    }

    // 2. Product Hover Micro Preview (max 480p, 24fps, stripped audio, Faststart, 500KB-1.5MB target)
    await runFfmpeg(probe.ffmpegPath, [
      '-y',
      '-i',
      filePath,
      '-vf',
      'scale=min(854\\,iw):min(480\\,ih):force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=24',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '28',
      '-maxrate',
      '750k',
      '-bufsize',
      '1500k',
      '-pix_fmt',
      'yuv420p',
      '-an',
      '-movflags',
      '+faststart',
      paths.previewMp4Path,
    ]);
    const previewBytes = fileSizeIfExists(paths.previewMp4Path);
    if (previewBytes > 0) {
      manifest.variants.previewMp4 = paths.urls.previewMp4;
      manifest.variants.previewMp4Bytes = previewBytes;
      writeManifest(paths.manifestPath, manifest);
    }

    // 3. Web HD H.264 (max 1080p, CRF 25, stripped audio, Faststart, 3MB-8MB target)
    await runFfmpeg(probe.ffmpegPath, [
      '-y',
      '-i',
      filePath,
      '-vf',
      'scale=min(1920\\,iw):min(1080\\,ih):force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '25',
      '-maxrate',
      '2800k',
      '-bufsize',
      '5600k',
      '-pix_fmt',
      'yuv420p',
      '-an',
      '-movflags',
      '+faststart',
      paths.webHdMp4Path,
    ]);
    const hdMp4Bytes = fileSizeIfExists(paths.webHdMp4Path);
    if (hdMp4Bytes > 0) {
      manifest.variants.webHdMp4 = paths.urls.webHdMp4;
      manifest.variants.webHdMp4Bytes = hdMp4Bytes;
      writeManifest(paths.manifestPath, manifest);
    }

    // 4. Dual-output WebM (VP9 constrained quality, optional best-effort so H.264 faststart always succeeds)
    try {
      await runFfmpeg(probe.ffmpegPath, [
        '-y',
        '-i',
        filePath,
        '-vf',
        'scale=min(1920\\,iw):min(1080\\,ih):force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-c:v',
        'libvpx-vp9',
        '-crf',
        '33',
        '-b:v',
        '1600k',
        '-maxrate',
        '2400k',
        '-bufsize',
        '4800k',
        '-deadline',
        'good',
        '-cpu-used',
        '4',
        '-row-mt',
        '1',
        '-an',
        paths.webHdWebmPath,
      ]);
      const webmBytes = fileSizeIfExists(paths.webHdWebmPath);
      if (webmBytes > 0) {
        manifest.variants.webHdWebm = paths.urls.webHdWebm;
        manifest.variants.webHdWebmBytes = webmBytes;
      }
    } catch (webmErr) {
      try {
        if (existsSync(paths.webHdWebmPath) && fileSizeIfExists(paths.webHdWebmPath) === 0) {
          unlinkSync(paths.webHdWebmPath);
        }
      } catch {
        // ignore cleanup error
      }
      console.warn(
        `[MPM VideoPipeline] VP9 WebM secondary encode skipped for ${filename}: ${
          webmErr instanceof Error ? webmErr.message : String(webmErr)
        }`
      );
    }

    manifest.status = 'ready';
    manifest.completedAt = new Date().toISOString();
    writeManifest(paths.manifestPath, manifest);
  } catch (err) {
    manifest.status = 'failed';
    manifest.completedAt = new Date().toISOString();
    manifest.error = err instanceof Error ? err.message : 'FFmpeg transcode failed';
    writeManifest(paths.manifestPath, manifest);
    console.warn(`[MPM VideoPipeline] Failed to transcode ${filename}:`, manifest.error);
  }
}

async function drainQueue() {
  if (workerRunning) return;
  workerRunning = true;
  try {
    while (jobQueue.length > 0) {
      const next = jobQueue.shift();
      if (!next) continue;
      activeJobSummary = {
        filename: next.filename,
        originalUrl: next.originalUrl,
        startedAt: new Date().toISOString(),
      };
      await processJob(next);
      activeJobSummary = null;
    }
  } finally {
    activeJobSummary = null;
    workerRunning = false;
  }
}

/**
 * Enqueues an uploaded raw video for non-blocking background optimization.
 */
export function enqueueVideoTranscode({ filePath, filename, originalUrl, sizeBytes }) {
  const paths = getVariantPaths(filename);
  const initialManifest = {
    status: 'queued',
    filename,
    originalUrl,
    originalSizeBytes: sizeBytes || fileSizeIfExists(filePath),
    queuedAt: new Date().toISOString(),
    error: null,
    variants: {},
  };
  writeManifest(paths.manifestPath, initialManifest);

  jobQueue.push({ filePath, filename, originalUrl, sizeBytes });
  setImmediate(() => {
    void drainQueue();
  });

  return initialManifest;
}

/**
 * Reads verified optimization metadata & ready variant URLs for an uploaded /uploads/<file> URL.
 */
export function getVideoOptimizationForUrl(videoUrl) {
  const raw = String(videoUrl || '').trim();
  if (!raw.startsWith('/uploads/') || raw.startsWith('/uploads/optimized/')) {
    return null;
  }
  const filename = raw.slice('/uploads/'.length).split('?')[0];
  if (!filename || filename.includes('/') || filename.includes('\\')) {
    return null;
  }
  const paths = getVariantPaths(filename);
  const manifest = readManifestSafe(paths.manifestPath);
  if (!manifest) return null;

  const verifiedVariants = {};
  if (fileSizeIfExists(paths.webHdMp4Path) > 0) {
    verifiedVariants.webHdMp4 = paths.urls.webHdMp4;
    verifiedVariants.webHdMp4Bytes = fileSizeIfExists(paths.webHdMp4Path);
  }
  if (fileSizeIfExists(paths.webHdWebmPath) > 0) {
    verifiedVariants.webHdWebm = paths.urls.webHdWebm;
    verifiedVariants.webHdWebmBytes = fileSizeIfExists(paths.webHdWebmPath);
  }
  if (fileSizeIfExists(paths.previewMp4Path) > 0) {
    verifiedVariants.previewMp4 = paths.urls.previewMp4;
    verifiedVariants.previewMp4Bytes = fileSizeIfExists(paths.previewMp4Path);
  }
  if (fileSizeIfExists(paths.posterWebpPath) > 0) {
    verifiedVariants.posterWebp = paths.urls.posterWebp;
    verifiedVariants.posterWebpBytes = fileSizeIfExists(paths.posterWebpPath);
  }

  return {
    ...manifest,
    variants: verifiedVariants,
  };
}

/**
 * Cleans up optimized sub-variants when the source uploaded video is purged from Trash.
 */
export function removeVideoOptimizationForFilename(filename) {
  const clean = basename(String(filename || '').trim());
  if (!clean) return false;
  const paths = getVariantPaths(clean);
  if (existsSync(paths.dir)) {
    rmSync(paths.dir, { recursive: true, force: true });
    return true;
  }
  return false;
}

export async function getPipelineStatus() {
  const ffmpeg = await detectFfmpegAvailability();
  return {
    ffmpeg,
    queueLength: jobQueue.length,
    activeJob: activeJobSummary,
  };
}
