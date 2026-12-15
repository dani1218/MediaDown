import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

// Keep this test isolated from the running application's temp directory and
// replace the real media engine with a deterministic local mock.
const ROOT = path.join(process.cwd(), '.tmp', `jobs-test-${process.pid}`);
const MOCK_ENGINE = path.join(ROOT, 'mock-ytdlp.mjs');
process.env.TEMP_DIR = path.join(ROOT, 'media');
process.env.DOWNLOAD_TIMEOUT_MS = '30000';

let jobManager;
let analysisStore;

const service = { id: 'instagram', name: 'Instagram' };

function imageItem(index) {
  return {
    id: `item:${index}`,
    index,
    mediaType: 'image',
    title: `Image ${index + 1}`,
    duration: null,
    width: 1080,
    height: 1080,
    format: 'jpg',
    downloadAvailable: true,
  };
}

function carouselAnalysis() {
  return {
    title: 'Mock public carousel',
    author: 'Test creator',
    description: null,
    thumbnailSource: null,
    mediaType: 'carousel',
    duration: null,
    durationSeconds: null,
    formats: [],
    items: [imageItem(0), imageItem(1), imageItem(2)],
    itemThumbnails: [null, null, null],
    note: null,
    platformNote: null,
  };
}

function singleImageAnalysis() {
  return {
    title: 'Mock public image',
    author: null,
    description: null,
    thumbnailSource: null,
    mediaType: 'image',
    duration: null,
    durationSeconds: null,
    formats: [],
    items: [imageItem(0)],
    itemThumbnails: [null],
    note: null,
    platformNote: null,
  };
}

async function waitForReady(jobId) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const job = jobManager.getPublicJob(jobId);
    if (job.status === 'ready' || job.status === 'failed') return job;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`job ${jobId} did not settle`);
}

before(async () => {
  await fs.mkdir(path.dirname(MOCK_ENGINE), { recursive: true });
  await fs.writeFile(
    MOCK_ENGINE,
    `#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const outputIndex = args.indexOf('-o');
if (outputIndex < 0) process.exit(2);

const template = args[outputIndex + 1];
const directory = path.dirname(template);
fs.mkdirSync(directory, { recursive: true });
console.log('download:  42.0%');

if (template.includes('autonumber')) {
  fs.writeFileSync(path.join(directory, 'media-01.jpg'), Buffer.alloc(1024, 1));
  fs.writeFileSync(path.join(directory, 'media-02.jpg'), Buffer.alloc(1024, 2));
  fs.writeFileSync(path.join(directory, 'media-03.jpg'), Buffer.alloc(1024, 3));
} else if (args.includes('-f')) {
  fs.writeFileSync(path.join(directory, 'media.mp4'), Buffer.alloc(2048, 4));
} else {
  fs.writeFileSync(path.join(directory, 'media.jpg'), Buffer.alloc(512, 5));
}
console.log('download: 100.0%');
`,
    { mode: 0o755 },
  );

  process.env.YTDLP_PATH = MOCK_ENGINE;
  ({ jobManager } = await import('../services/jobManager.js'));
  ({ analysisStore } = await import('../services/analysisStore.js'));
});

after(async () => {
  for (const job of jobManager?.jobs?.values?.() || []) {
    jobManager.destroyJob(job);
  }
  await fs.rm(ROOT, { recursive: true, force: true });
});

test('carousel jobs package every item into a real ZIP archive', async () => {
  const created = analysisStore.create({
    sourceUrl: 'https://www.instagram.com/p/MOCKCAROUSEL/',
    service,
    analysis: carouselAnalysis(),
  });
  const record = analysisStore.get(created.analysisId);

  const started = jobManager.createJob({ record, archiveAll: true, ip: '127.0.0.1' });
  assert.match(started.status, /^(queued|processing)$/);
  assert.equal(started.mediaType, 'carousel');

  const job = await waitForReady(started.jobId);
  assert.equal(job.status, 'ready', JSON.stringify(job.error || {}));
  assert.equal(job.contentType, 'application/zip');
  assert.match(job.fileName, /\.zip$/);
  assert.ok(job.fileSize > 0);
  assert.ok(job.fileSizeLabel);
  assert.match(job.downloadUrl, /^\/api\/download\/file\//);

  const internal = jobManager.getJob(started.jobId);
  const archive = await fs.readFile(internal.filePath);
  assert.equal(archive.subarray(0, 2).toString('ascii'), 'PK', 'file must be a ZIP archive');

  assert.throws(
    () => jobManager.getFile(started.jobId, 'not-the-right-token'),
    (error) => error.code === 'INVALID_DOWNLOAD_TOKEN',
  );
  assert.equal(jobManager.getFile(started.jobId, internal.token), internal);
});

test('a single image item downloads without playlist flags', async () => {
  const created = analysisStore.create({
    sourceUrl: 'https://www.instagram.com/p/MOCKIMAGE/',
    service,
    analysis: singleImageAnalysis(),
  });
  const record = analysisStore.get(created.analysisId);

  const started = jobManager.createJob({ record, itemIndex: 0, ip: '127.0.0.2' });
  const job = await waitForReady(started.jobId);
  assert.equal(job.status, 'ready', JSON.stringify(job.error || {}));
  assert.equal(job.contentType, 'image/jpeg');
  assert.match(job.fileName, /\.jpg$/);
  assert.equal(job.progress, 100);
});

test('expired or unknown jobs fail with a clear error', () => {
  assert.throws(
    () => jobManager.getPublicJob('00000000-0000-4000-8000-000000000000'),
    (error) => error.code === 'JOB_NOT_FOUND',
  );
});
