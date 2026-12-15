import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createApp } from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';

const TEMP_MARKER = '.mediadown-temp';
const DEFAULT_TEMP_DIR = path.resolve(process.cwd(), '.tmp', 'mediadown');

const app = createApp();

function engineVersion() {
  try {
    return execFileSync(config.ytdlpPath, ['--version'], {
      encoding: 'utf8',
      timeout: 5000,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

async function prepareTempDirectory() {
  await fs.mkdir(config.tempDir, { recursive: true });
  const entries = await fs.readdir(config.tempDir);

  const isDefaultDirectory = config.tempDir === DEFAULT_TEMP_DIR;
  if (!isDefaultDirectory && entries.length > 0 && !entries.includes(TEMP_MARKER)) {
    throw new Error(
      'Refusing to clear a non-empty custom TEMP_DIR without a MediaDown marker. ' +
        'Choose a dedicated empty directory or clear it yourself.',
    );
  }

  // Only remove contents, never the configured directory itself. A marker file
  // prevents an accidental TEMP_DIR misconfiguration from deleting user data.
  for (const entry of entries) {
    if (entry === TEMP_MARKER) continue;
    await fs.rm(path.join(config.tempDir, entry), { recursive: true, force: true });
  }
  await fs.writeFile(path.join(config.tempDir, TEMP_MARKER), `${new Date().toISOString()}\n`);
}

const version = engineVersion();
if (!version) {
  logger.warn('yt-dlp is not available. Install it before processing downloads.', {
    configuredPath: config.ytdlpPath,
  });
} else {
  logger.info('Media engine ready', { engine: 'yt-dlp', version });
}

try {
  await prepareTempDirectory();
} catch (error) {
  logger.error('Could not prepare the temporary download directory', {
    tempDir: config.tempDir,
    message: error.message,
  });
  process.exit(1);
}

const server = app.listen(config.port, '0.0.0.0', () => {
  logger.info('MediaDown API listening', {
    port: config.port,
    environment: config.env,
    maxDownloadMb: config.maxDownloadMb,
    maxConcurrentDownloads: config.maxConcurrentDownloads,
  });
});

let closing = false;
function shutdown(signal) {
  if (closing) return;
  closing = true;
  logger.info('Shutting down MediaDown', { signal });
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 8000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { reason: String(reason) });
});
