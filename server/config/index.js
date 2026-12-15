import 'dotenv/config';
import path from 'node:path';

const numberFromEnv = (name, fallback) => {
  const value = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

const listFromEnv = (name, fallback = []) => {
  const value = process.env[name];
  if (!value) return fallback;
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const isProduction = process.env.NODE_ENV === 'production';

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction,
  port: numberFromEnv('PORT', 3001),
  trustProxy: process.env.TRUST_PROXY ?? 'loopback',
  corsOrigins: listFromEnv('CORS_ORIGINS', [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]),

  ytdlpPath: process.env.YTDLP_PATH || 'yt-dlp',
  ffmpegPath: process.env.FFMPEG_PATH || 'ffmpeg',

  maxDownloadMb: numberFromEnv('MAX_DOWNLOAD_MB', 250),
  maxArchiveMb: numberFromEnv('MAX_ARCHIVE_MB', 500),
  maxConcurrentDownloads: numberFromEnv('MAX_CONCURRENT_DOWNLOADS', 2),
  maxQueuedJobs: numberFromEnv('MAX_QUEUED_JOBS', 30),
  maxActiveJobsPerIp: numberFromEnv('MAX_ACTIVE_JOBS_PER_IP', 4),

  analyzeTimeoutMs: numberFromEnv('ANALYZE_TIMEOUT_MS', 60_000),
  downloadTimeoutMs: numberFromEnv('DOWNLOAD_TIMEOUT_MS', 10 * 60_000),
  analysisTtlMs: numberFromEnv('ANALYSIS_TTL_MS', 10 * 60_000),
  jobTtlMs: numberFromEnv('JOB_TTL_MS', 15 * 60_000),
  thumbnailTimeoutMs: numberFromEnv('THUMBNAIL_TIMEOUT_MS', 15_000),
  thumbnailMaxBytes: numberFromEnv('THUMBNAIL_MAX_BYTES', 8 * 1024 * 1024),

  tempDir: path.resolve(process.env.TEMP_DIR || path.join(process.cwd(), '.tmp', 'mediadown')),
  distDir: path.resolve(process.cwd(), 'dist'),

  maxAnalysisEntries: 1000,
  maxJobEntries: 250,
  maxPlaylistItems: 20,
};
