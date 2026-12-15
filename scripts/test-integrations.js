#!/usr/bin/env node
/**
 * MediaDown live integration check.
 *
 * This script talks to a running MediaDown server and verifies the real
 * platform adapters. It is intentionally separate from `npm test` because it
 * depends on third-party platforms, network access, and rate limits.
 *
 * Usage:
 *   npm run test:integrations
 *   npm run test:integrations -- --download
 *   npm run test:integrations -- --platforms=youtube,reddit
 *   MEDIADOWN_BASE_URL=https://mediadown.example npm run test:integrations
 *
 * Exit codes:
 *   0  Every requested check passed (or --best-effort with at least one pass)
 *   1  At least one check failed
 *   2  The server was unreachable or misconfigured
 */

const BASE_URL = (process.env.MEDIADOWN_BASE_URL || 'http://127.0.0.1:3001').replace(/\/$/, '');
const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith('--')));
const bestEffort = flags.has('--best-effort');
const shouldDownload = flags.has('--download');
const platformFilter = args
  .find((arg) => arg.startsWith('--platforms='))
  ?.slice('--platforms='.length)
  .split(',')
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

const SAMPLES = [
  { id: 'youtube', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  { id: 'facebook', url: 'https://www.facebook.com/watch/?v=10153231379946729' },
  { id: 'instagram', url: 'https://www.instagram.com/reel/C4Vw9JqLqgK/' },
  { id: 'tiktok', url: 'https://www.tiktok.com/@scout2015/video/6718335390845095173' },
  { id: 'x', url: 'https://x.com/NASA/status/1778892190271553746' },
  { id: 'pinterest', url: 'https://www.pinterest.com/pin/1136455373769683/' },
  { id: 'reddit', url: 'https://www.reddit.com/r/interestingasfuck/comments/1c0v0xq/' },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function color(code, text) {
  if (!process.stdout.isTTY) return text;
  return `\u001b[${code}m${text}\u001b[0m`;
}

const green = (text) => color('32', text);
const red = (text) => color('31', text);
const yellow = (text) => color('33', text);
const dim = (text) => color('2', text);

async function api(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok || body?.success === false) {
    const error = new Error(body?.error?.message || `HTTP ${response.status}`);
    error.code = body?.error?.code || `HTTP_${response.status}`;
    error.status = response.status;
    error.requestId = body?.requestId;
    throw error;
  }

  return body;
}

async function checkHealth() {
  try {
    const body = await api('/api/health');
    console.log(`${green('PASS')} health            ${dim(body.service)} up ${body.uptimeSeconds}s`);
    return true;
  } catch (error) {
    console.log(`${red('FAIL')} health            ${error.code}: ${error.message}`);
    return false;
  }
}

async function checkPlatforms() {
  try {
    const body = await api('/api/platforms');
    const ids = body.platforms.map((platform) => platform.id);
    if (ids.length !== 7) {
      console.log(`${red('FAIL')} platforms         expected 7 adapters, received ${ids.length}`);
      return false;
    }
    console.log(`${green('PASS')} platforms         ${ids.join(', ')}`);
    return true;
  } catch (error) {
    console.log(`${red('FAIL')} platforms         ${error.code}: ${error.message}`);
    return false;
  }
}

function summarizeAnalysis(analysis, expectedPlatform) {
  if (analysis.platform !== expectedPlatform) {
    throw new Error(`expected platform ${expectedPlatform}, received ${analysis.platform}`);
  }
  if (!analysis.analysisId) throw new Error('response is missing analysisId');
  if (!['video', 'image', 'carousel'].includes(analysis.mediaType)) {
    throw new Error(`unexpected mediaType ${analysis.mediaType}`);
  }
  if (analysis.mediaType === 'video' && !analysis.formats?.length) {
    throw new Error('video analysis returned no formats');
  }
  if (analysis.mediaType !== 'video' && !analysis.items?.length) {
    throw new Error(`${analysis.mediaType} analysis returned no items`);
  }
  const parts = [analysis.mediaType];
  if (analysis.mediaType === 'video') parts.push(`${analysis.formats.length} formats`);
  if (analysis.mediaType !== 'video') parts.push(`${analysis.itemCount} items`);
  if (analysis.duration) parts.push(analysis.duration);
  return parts.join(' · ');
}

async function checkPlatform(sample) {
  const started = Date.now();
  try {
    const analysis = await api('/api/download/analyze', {
      method: 'POST',
      body: JSON.stringify({ url: sample.url }),
    });
    const summary = summarizeAnalysis(analysis, sample.id);
    console.log(
      `${green('PASS')} ${sample.id.padEnd(17)} ${summary} ${dim(`${Date.now() - started}ms`)}`,
    );
    return { ok: true, analysis };
  } catch (error) {
    console.log(`${red('FAIL')} ${sample.id.padEnd(17)} ${error.code}: ${error.message}`);
    return { ok: false, error };
  }
}

async function checkInvalidInput() {
  try {
    await api('/api/download/analyze', {
      method: 'POST',
      body: JSON.stringify({ url: 'https://vimeo.com/123456789' }),
    });
    console.log(`${red('FAIL')} invalid input     unsupported host was accepted`);
    return false;
  } catch (error) {
    if (error.code === 'UNSUPPORTED_PLATFORM') {
      console.log(`${green('PASS')} invalid input     unsupported host rejected`);
      return true;
    }
    console.log(`${red('FAIL')} invalid input     expected UNSUPPORTED_PLATFORM, received ${error.code}`);
    return false;
  }
}

async function checkDownload(analysis) {
  if (!analysis || analysis.mediaType !== 'video' || !analysis.formats?.length) {
    console.log(`${yellow('SKIP')} download          no analyzed video available`);
    return null;
  }

  // Use the smallest video rendition so the check finishes quickly even when
  // the source offers 4K. The streaming behaviour is the same at any quality.
  const format =
    [...analysis.formats]
      .filter((item) => item.kind === 'video')
      .sort((a, b) => (a.height ?? Number.MAX_SAFE_INTEGER) - (b.height ?? Number.MAX_SAFE_INTEGER))[0] ||
    analysis.formats[analysis.formats.length - 1];
  console.log(dim(`\nPreparing a real download at ${format.label} for job verification…`));

  let job;
  try {
    job = await api('/api/download/start', {
      method: 'POST',
      body: JSON.stringify({ analysisId: analysis.analysisId, formatId: format.id }),
    });
  } catch (error) {
    console.log(`${red('FAIL')} download start    ${error.code}: ${error.message}`);
    return false;
  }

  const deadline = Date.now() + 10 * 60_000;
  let lastProgress = -1;
  while (Date.now() < deadline) {
    if (job.status === 'ready') break;
    if (job.status === 'failed') {
      console.log(`${red('FAIL')} download          ${job.error?.code}: ${job.error?.message}`);
      return false;
    }
    if (job.progress !== lastProgress) {
      lastProgress = job.progress;
      process.stdout.write(`\r${dim('progress')} ${String(job.progress).padStart(3)}% ${job.stage.padEnd(12)}`);
    }
    await sleep(1200);
    try {
      job = await api(`/api/download/jobs/${job.jobId}`);
    } catch (error) {
      console.log(`\n${red('FAIL')} download poll     ${error.code}: ${error.message}`);
      return false;
    }
  }
  process.stdout.write('\r');

  if (job.status !== 'ready') {
    console.log(`${red('FAIL')} download          timed out after 10 minutes`);
    return false;
  }

  try {
    const response = await fetch(`${BASE_URL}${job.downloadUrl}`, {
      headers: { Range: 'bytes=0-1023' },
    });
    if (!response.ok) throw new Error(`file endpoint returned HTTP ${response.status}`);
    const contentType = response.headers.get('content-type') || 'unknown';
    const reader = response.body?.getReader();
    let bytes = 0;
    if (reader) {
      const chunk = await reader.read();
      bytes = chunk.value?.byteLength || 0;
      await reader.cancel();
    }
    if (bytes <= 0) throw new Error('file endpoint returned no data');
    console.log(
      `${green('PASS')} download          ${job.fileSizeLabel} ${job.fileName} (${contentType})`,
    );
    return true;
  } catch (error) {
    console.log(`${red('FAIL')} download file     ${error.message}`);
    return false;
  }
}

async function main() {
  console.log(dim(`MediaDown integration check → ${BASE_URL}\n`));

  const samples = platformFilter
    ? SAMPLES.filter((sample) => platformFilter.includes(sample.id))
    : SAMPLES;

  if (!samples.length) {
    console.error(red(`No matching platforms in: ${platformFilter?.join(', ')}`));
    process.exit(2);
  }

  let healthy;
  try {
    healthy = await checkHealth();
  } catch {
    healthy = false;
  }
  if (!healthy) {
    console.error(
      red(`\nThe server at ${BASE_URL} is not reachable. Start it with "npm run dev" or "npm start".`),
    );
    process.exit(2);
  }

  const platformsOk = await checkPlatforms();
  const invalidOk = await checkInvalidInput();

  const results = [];
  let firstVideo = null;
  for (const sample of samples) {
    const result = await checkPlatform(sample);
    results.push(result);
    if (result.ok && !firstVideo && result.analysis.mediaType === 'video') {
      firstVideo = result.analysis;
    }
    // Stay comfortably below the analyze rate limit of 12/minute.
    await sleep(400);
  }

  let downloadOk = null;
  if (shouldDownload) {
    downloadOk = await checkDownload(firstVideo);
  }

  const passed = results.filter((result) => result.ok).length;
  const failed = results.length - passed;
  console.log(
    `\n${failed === 0 ? green('All platform checks passed') : yellow(`${passed}/${results.length} platform checks passed`)}`,
  );

  if (!platformsOk || !invalidOk) process.exit(1);
  if (downloadOk === false) process.exit(1);
  if (failed > 0 && !(bestEffort && passed > 0)) process.exit(1);
  if (failed > 0 && bestEffort) {
    console.log(dim('Best-effort mode: partial platform failures are reported but not fatal.'));
  }
}

main().catch((error) => {
  console.error(red(`Unexpected integration failure: ${error.stack || error.message}`));
  process.exit(2);
});
