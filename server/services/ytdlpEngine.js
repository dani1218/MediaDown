import { spawn } from 'node:child_process';
import { config } from '../config/index.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const MAX_CAPTURE_BYTES = 12 * 1024 * 1024;

function stripAnsi(value) {
  return String(value || '').replace(/\u001b\[[0-9;]*m/g, '');
}

function friendlyEngineError(stderr, code) {
  const text = stripAnsi(stderr).toLowerCase();
  const make = (errorCode, message) => new AppError(422, errorCode, message);

  if (!text) {
    return new AppError(502, 'PROVIDER_ERROR', 'The media service did not return a usable response. Please try again.');
  }
  if (/timed out|timeout/.test(text)) {
    return new AppError(504, 'PROVIDER_TIMEOUT', 'The platform took too long to respond. Please try again.');
  }
  if (/private (video|account|content)|login required|log in|sign in|authentication|requires? authentication/.test(text)) {
    return make('PRIVATE_CONTENT', 'This content is private or requires sign-in. MediaDown only supports public content.');
  }
  if (/age.?restricted|confirm your age|inappropriate for some users/.test(text)) {
    return make('AGE_RESTRICTED', 'This content is age-restricted and cannot be processed without an authenticated session.');
  }
  if (/members.?only|subscription|premium/.test(text)) {
    return make('MEMBERS_ONLY', 'This content is limited to subscribers or members and is not publicly available.');
  }
  if (/rate.?limit|too many requests|http error 429/.test(text)) {
    return make('PLATFORM_RATE_LIMITED', 'The platform is temporarily rate-limiting requests. Please try again in a few minutes.');
  }
  if (/not available in your country|geo.?restrict|region/.test(text)) {
    return make('GEO_RESTRICTED', 'This content is not available in the server’s region.');
  }
  if (/deleted|removed|no longer available|video unavailable|content is not available|404/.test(text)) {
    return make('MEDIA_UNAVAILABLE', 'This media is unavailable, deleted, or no longer public.');
  }
  if (/unsupported url|no suitable extractor|not a valid url/.test(text)) {
    return make('UNSUPPORTED_URL', 'That link is not a supported public media URL.');
  }
  if (/requested format is not available|no video formats found/.test(text)) {
    return make('FORMAT_UNAVAILABLE', 'The selected quality is no longer available. Please analyze the link again.');
  }
  if (/file is larger than max-filesize|max filesize/.test(text)) {
    return make('FILE_TOO_LARGE', `This file exceeds the ${config.maxDownloadMb} MB download limit.`);
  }
  if (/unable to download webpage|connection|network|temporary failure|getaddrinfo|ssl/.test(text)) {
    return new AppError(502, 'NETWORK_ERROR', 'MediaDown could not reach the platform. Check the link or try again shortly.');
  }
  if (/no downloadable|no media|no formats/.test(text)) {
    return make('NO_MEDIA', 'No downloadable media was found at this link.');
  }

  logger.warn('Unmapped media engine error', { code, stderr: stripAnsi(stderr).slice(-1200) });
  return new AppError(422, 'PROCESSING_FAILED', 'The platform could not provide this media. It may be restricted or unsupported.');
}

export function runYtDlp(args, options = {}) {
  const {
    timeoutMs = config.analyzeTimeoutMs,
    onProgress,
    onStage,
    maxCaptureBytes = MAX_CAPTURE_BYTES,
  } = options;

  return new Promise((resolve, reject) => {
    const child = spawn(config.ytdlpPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        LC_ALL: 'C',
        LANG: 'C',
        PYTHONIOENCODING: 'utf-8',
        NO_COLOR: '1',
      },
    });

    let stdout = '';
    let stderr = '';
    let settled = false;
    let timedOut = false;
    let overflowed = false;

    const finish = (callback) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      callback();
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    const capture = (chunk, target) => {
      if (overflowed) return;
      const text = chunk.toString('utf8');
      if (target === 'stdout') {
        stdout += text;
        if (stdout.length > maxCaptureBytes) {
          overflowed = true;
          child.kill('SIGKILL');
        }
        if (onProgress) {
          for (const line of text.split(/\r?\n/)) {
            const match = line.match(/^\s*(\d{1,3}(?:\.\d+)?)\s*%\s*$/);
            if (match) {
              onProgress(Math.min(99, Math.max(0, Number.parseFloat(match[1]))));
            }
          }
        }
      } else {
        stderr += text;
        if (stderr.length > maxCaptureBytes) {
          overflowed = true;
          child.kill('SIGKILL');
        }
        for (const line of text.split(/\r?\n/)) {
          const match = line.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
          if (match && onProgress) {
            onProgress(Math.min(99, Math.max(0, Number.parseFloat(match[1]))));
          }
          if (/\[Merger\]|Merging formats|\[ExtractAudio\]|\[VideoConvertor\]/i.test(line) && onStage) {
            onStage('merging');
          }
          if (/Destination:/.test(line) && onStage) {
            onStage('saving');
          }
        }
      }
    };

    child.stdout.on('data', (chunk) => capture(chunk, 'stdout'));
    child.stderr.on('data', (chunk) => capture(chunk, 'stderr'));

    child.on('error', (error) => {
      finish(() => {
        if (error.code === 'ENOENT') {
          reject(
            new AppError(
              503,
              'ENGINE_UNAVAILABLE',
              'The media engine is not installed on this server. Please contact the site administrator.',
            ),
          );
        } else {
          reject(new AppError(500, 'ENGINE_ERROR', 'The media engine could not be started.'));
        }
      });
    });

    child.on('close', (code) => {
      finish(() => {
        if (timedOut) {
          reject(
            new AppError(504, 'PROVIDER_TIMEOUT', 'The platform took too long to respond. Please try again.'),
          );
          return;
        }
        if (overflowed) {
          reject(new AppError(502, 'PROVIDER_RESPONSE_TOO_LARGE', 'The platform returned too much data.'));
          return;
        }
        if (code !== 0) {
          reject(friendlyEngineError(stderr, code));
          return;
        }
        resolve({ stdout, stderr, code });
      });
    });
  });
}

export async function inspectMedia(url, options = {}) {
  const args = [
    '--ignore-config',
    '--no-warnings',
    '--no-call-home',
    '--skip-download',
    '--dump-single-json',
    '--no-write-thumbnail',
    '--no-write-info-json',
    '--no-write-description',
    '--no-write-comments',
    '--socket-timeout',
    '20',
    '--retries',
    '2',
    '--extractor-retries',
    '2',
    '--playlist-end',
    String(options.maxPlaylistItems || config.maxPlaylistItems),
    ...(options.noPlaylist ? ['--no-playlist'] : []),
    '--',
    url,
  ];

  const { stdout } = await runYtDlp(args, {
    timeoutMs: options.timeoutMs || config.analyzeTimeoutMs,
  });

  const jsonStart = stdout.indexOf('{');
  if (jsonStart < 0) {
    throw new AppError(502, 'PROVIDER_ERROR', 'The media service returned an unreadable response.');
  }

  try {
    return JSON.parse(stdout.slice(jsonStart));
  } catch {
    throw new AppError(502, 'PROVIDER_ERROR', 'The media service returned invalid metadata.');
  }
}
