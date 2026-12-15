import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import archiver from 'archiver';
import { config } from '../config/index.js';
import { runYtDlp } from './ytdlpEngine.js';
import { AppError } from '../utils/errors.js';
import { formatBytes, sanitizeFileName } from '../utils/format.js';
import { logger } from '../utils/logger.js';

const ACTIVE_STATES = new Set(['queued', 'processing']);
const MEDIA_EXTENSIONS = new Set([
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.mkv',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.avif',
]);

const MIME_TYPES = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
  '.mkv': 'video/x-matroska',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.zip': 'application/zip',
};

function buildFormatSelector(formatId, audioMode) {
  if (audioMode === 'included') return formatId;
  // A separate audio stream is merged by yt-dlp when the source is video-only.
  return `${formatId}+bestaudio[ext=m4a]/${formatId}+bestaudio/${formatId}`;
}

function assertSafeFormatId(formatId) {
  if (!formatId || formatId.length > 200 || /[\s\u0000-\u001f]/.test(formatId)) {
    throw new AppError(400, 'FORMAT_UNAVAILABLE', 'The selected format is invalid.');
  }
}

function createToken() {
  return randomBytes(32).toString('hex');
}

function tokensMatch(expected, received) {
  if (typeof received !== 'string') return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function listMediaFiles(directory) {
  const entries = await fsp.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (entry.name.endsWith('.part') || entry.name.endsWith('.ytdl')) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!MEDIA_EXTENSIONS.has(ext)) continue;
    const filePath = path.join(directory, entry.name);
    const stat = await fsp.stat(filePath);
    if (stat.size > 0) files.push({ path: filePath, name: entry.name, ext, size: stat.size });
  }
  return files.sort((a, b) => b.size - a.size);
}

function zipDirectory(files, destination, title) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(destination);
    const archive = archiver('zip', { zlib: { level: 6 } });

    output.on('close', () => resolve(archive.pointer()));
    output.on('error', reject);
    archive.on('error', reject);
    archive.on('warning', (error) => {
      if (error.code !== 'ENOENT') reject(error);
    });

    archive.pipe(output);
    files.forEach((file, index) => {
      const ext = file.ext;
      const entryName = `${String(index + 1).padStart(2, '0')}-${sanitizeFileName(title, 'media')}${ext}`;
      archive.file(file.path, { name: entryName });
    });
    archive.finalize();
  });
}

class JobManager {
  constructor() {
    this.jobs = new Map();
    this.queue = [];
    this.running = 0;
    this.cleanupTimer = setInterval(() => this.cleanup(), 30_000);
    this.cleanupTimer.unref?.();
    fs.mkdirSync(config.tempDir, { recursive: true });
  }

  activeJobsForIp(ip) {
    let count = 0;
    for (const job of this.jobs.values()) {
      if (job.ip === ip && ACTIVE_STATES.has(job.status)) count += 1;
    }
    return count;
  }

  createJob({ record, format, itemIndex, archiveAll, ip }) {
    if (this.activeJobsForIp(ip) >= config.maxActiveJobsPerIp) {
      throw new AppError(429, 'TOO_MANY_JOBS', 'You already have several downloads in progress. Please wait for one to finish.');
    }
    if (this.queue.length >= config.maxQueuedJobs) {
      throw new AppError(503, 'QUEUE_FULL', 'The download queue is busy. Please try again in a moment.');
    }

    const analysis = record.publicAnalysis;
    const selection = {};

    if (archiveAll) {
      if (analysis.mediaType !== 'carousel') {
        throw new AppError(400, 'INVALID_SELECTION', 'This post does not contain multiple downloadable items.');
      }
      selection.mode = 'archive';
      selection.kind = 'archive';
    } else if (format) {
      if (!analysis.formats.some((candidate) => candidate.id === format.id)) {
        throw new AppError(400, 'FORMAT_UNAVAILABLE', 'That quality is not available for this media.');
      }
      selection.mode = 'video';
      selection.kind = 'video';
      selection.format = format;
      selection.formatId = format.id.slice(4);
      assertSafeFormatId(selection.formatId);
      selection.container = format.format === 'webm' ? 'webm' : 'mp4';
    } else {
      const index = Number(itemIndex);
      if (!Number.isInteger(index) || index < 0 || index >= analysis.items.length) {
        throw new AppError(400, 'INVALID_SELECTION', 'Select a valid media item to download.');
      }
      const item = analysis.items[index];
      selection.mode = 'item';
      selection.kind = item.mediaType;
      selection.itemIndex = index;
      selection.playlistItem = index + 1;
      selection.container = item.mediaType === 'image' ? null : 'mp4';
    }

    const id = randomUUID();
    const token = createToken();
    const job = {
      id,
      token,
      ip,
      status: 'queued',
      progress: 0,
      stage: 'queued',
      createdAt: Date.now(),
      expiresAt: Date.now() + config.downloadTimeoutMs + config.jobTtlMs,
      record,
      selection,
      platform: record.serviceId,
      platformName: record.serviceName,
      title: analysis.title,
      mediaType: analysis.mediaType,
      sourceUrl: record.sourceUrl,
      directory: path.join(config.tempDir, id),
      filePath: null,
      fileName: null,
      contentType: null,
      size: null,
      error: null,
    };

    this.jobs.set(id, job);
    this.queue.push(id);
    this.pruneJobMap();
    this.processQueue();
    return this.publicJob(job);
  }

  publicJob(job) {
    const payload = {
      success: true,
      jobId: job.id,
      status: job.status,
      progress: Math.round(job.progress),
      stage: job.stage,
      platform: job.platform,
      platformName: job.platformName,
      title: job.title,
      mediaType: job.mediaType,
      createdAt: new Date(job.createdAt).toISOString(),
      expiresAt: new Date(job.expiresAt).toISOString(),
    };

    if (job.status === 'ready') {
      payload.fileName = job.fileName;
      payload.contentType = job.contentType;
      payload.fileSize = job.size;
      payload.fileSizeLabel = formatBytes(job.size);
      payload.downloadUrl = `/api/download/file/${job.id}?token=${job.token}`;
    }
    if (job.status === 'failed') {
      payload.error = {
        code: job.error?.code || 'DOWNLOAD_FAILED',
        message: job.error?.message || 'The download could not be prepared.',
      };
    }
    return payload;
  }

  getJob(id) {
    const job = this.jobs.get(String(id || ''));
    if (!job) {
      throw new AppError(404, 'JOB_NOT_FOUND', 'This download job was not found or has expired.');
    }
    return job;
  }

  getPublicJob(id) {
    return this.publicJob(this.getJob(id));
  }

  getFile(id, token) {
    const job = this.getJob(id);
    if (job.status !== 'ready' || !job.filePath) {
      throw new AppError(409, 'JOB_NOT_READY', 'This download is not ready yet.');
    }
    if (!tokensMatch(job.token, token)) {
      throw new AppError(403, 'INVALID_DOWNLOAD_TOKEN', 'This download link is invalid or has expired.');
    }
    if (job.expiresAt <= Date.now()) {
      this.destroyJob(job);
      throw new AppError(410, 'DOWNLOAD_EXPIRED', 'This download has expired. Please prepare it again.');
    }
    return job;
  }

  processQueue() {
    while (this.running < config.maxConcurrentDownloads && this.queue.length > 0) {
      const jobId = this.queue.shift();
      const job = this.jobs.get(jobId);
      if (!job || job.status !== 'queued') continue;
      this.running += 1;
      this.runJob(job)
        .catch(() => {})
        .finally(() => {
          this.running -= 1;
          this.processQueue();
        });
    }
  }

  async runJob(job) {
    job.status = 'processing';
    job.stage = 'requesting';
    job.progress = 3;

    try {
      await fsp.mkdir(job.directory, { recursive: true });

      const args = [
        '--ignore-config',
        '--no-warnings',
        '--no-call-home',
        '--newline',
        '--no-write-thumbnail',
        '--no-write-info-json',
        '--no-write-description',
        '--no-write-comments',
        '--no-mtime',
        '--socket-timeout',
        '30',
        '--retries',
        '3',
        '--fragment-retries',
        '5',
        '--concurrent-fragments',
        '4',
        '--max-filesize',
        String(config.maxDownloadMb * 1024 * 1024),
        '--progress',
        '--progress-template',
        'download:%(progress._percent_str)s',
        '--print',
        'after_move:filepath',
        '-o',
        job.selection.mode === 'archive'
          ? path.join(job.directory, 'media-%(autonumber)02d.%(ext)s')
          : path.join(job.directory, 'media.%(ext)s'),
      ];

      if (job.selection.mode === 'video' || !job.selection.playlistItem) {
        args.push('--no-playlist');
      }
      if (job.selection.mode === 'archive') args.push('--ignore-errors');
      if (job.selection.playlistItem) {
        args.push('--playlist-items', String(job.selection.playlistItem));
      }

      if (job.selection.mode === 'video') {
        args.push('-f', buildFormatSelector(job.selection.formatId, job.selection.format.audio));
        args.push('--merge-output-format', job.selection.container);
      } else if (job.selection.kind === 'video') {
        args.push('-f', 'bestvideo*+bestaudio/best');
        args.push('--merge-output-format', 'mp4');
      }

      args.push('--', job.sourceUrl);

      await runYtDlp(args, {
        timeoutMs: config.downloadTimeoutMs,
        onProgress: (percent) => {
          job.progress = Math.max(job.progress, Math.min(94, 5 + percent * 0.89));
          job.stage = 'downloading';
        },
        onStage: (stage) => {
          job.stage = stage;
          job.progress = Math.max(job.progress, stage === 'merging' ? 96 : 97);
        },
      });

      const files = await listMediaFiles(job.directory);
      if (!files.length) {
        throw new AppError(
          422,
          'NO_DOWNLOADABLE_MEDIA',
          'No downloadable media was produced. The post may be restricted or contain unsupported media.',
        );
      }

      job.stage = 'packaging';
      job.progress = 97;

      if (job.selection.mode === 'archive') {
        const totalSize = files.reduce((sum, file) => sum + file.size, 0);
        if (totalSize > config.maxArchiveMb * 1024 * 1024) {
          throw new AppError(
            413,
            'ARCHIVE_TOO_LARGE',
            `This carousel exceeds the ${config.maxArchiveMb} MB ZIP limit. Download items individually instead.`,
          );
        }
        const zipPath = path.join(job.directory, 'mediadown.zip');
        await zipDirectory(files, zipPath, job.title);
        const stat = await fsp.stat(zipPath);
        this.finishJob(job, zipPath, `${sanitizeFileName(job.title, 'mediadown-carousel')}.zip`, 'application/zip', stat.size);
      } else {
        const file = files[0];
        if (file.size > config.maxDownloadMb * 1024 * 1024) {
          throw new AppError(413, 'FILE_TOO_LARGE', `This file exceeds the ${config.maxDownloadMb} MB download limit.`);
        }
        const extension = file.ext === '.jpeg' ? '.jpg' : file.ext;
        const contentType = MIME_TYPES[extension] || 'application/octet-stream';
        this.finishJob(job, file.path, `${sanitizeFileName(job.title, 'mediadown-file')}${extension}`, contentType, file.size);
      }
    } catch (error) {
      job.status = 'failed';
      job.stage = 'failed';
      job.progress = 0;
      job.error =
        error instanceof AppError
          ? error
          : new AppError(500, 'DOWNLOAD_FAILED', 'The download could not be prepared. Please try again.');
      job.expiresAt = Date.now() + 90_000;
      logger.warn('Download job failed', {
        jobId: job.id,
        platform: job.platform,
        code: job.error.code,
        message: job.error.message,
      });
      await fsp.rm(job.directory, { recursive: true, force: true }).catch(() => {});
    }
  }

  finishJob(job, filePath, fileName, contentType, size) {
    job.status = 'ready';
    job.stage = 'ready';
    job.progress = 100;
    job.filePath = filePath;
    job.fileName = fileName;
    job.contentType = contentType;
    job.size = size;
    job.expiresAt = Date.now() + config.jobTtlMs;
  }

  destroyJob(job) {
    if (!job) return;
    this.jobs.delete(job.id);
    fsp.rm(job.directory, { recursive: true, force: true }).catch(() => {});
  }

  cleanup() {
    const now = Date.now();
    for (const job of this.jobs.values()) {
      if (job.expiresAt <= now) {
        this.destroyJob(job);
      } else if (['ready', 'failed'].includes(job.status)) {
        const age = now - job.createdAt;
        if (age > config.downloadTimeoutMs + config.jobTtlMs * 2) this.destroyJob(job);
      }
    }
    this.pruneJobMap();
  }

  pruneJobMap() {
    while (this.jobs.size > config.maxJobEntries) {
      const oldest = [...this.jobs.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
      if (oldest) this.destroyJob(oldest);
    }
  }
}

export const jobManager = new JobManager();
