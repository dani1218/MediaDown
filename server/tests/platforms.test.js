import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectPlatform,
  getPlatformById,
  getPlatforms,
} from '../services/platformRegistry.js';
import { resolveShareUrl } from '../services/shareResolver.js';
import { facebookService } from '../services/facebookService.js';

const SAMPLES = {
  youtube: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  facebook: 'https://www.facebook.com/watch/?v=10153231379946729',
  instagram: 'https://www.instagram.com/reel/C4Vw9JqLqgK/',
  tiktok: 'https://www.tiktok.com/@scout2015/video/6718335390845095173',
  x: 'https://x.com/NASA/status/1778892190271553746',
  pinterest: 'https://www.pinterest.com/pin/1136455373769683/',
  reddit: 'https://www.reddit.com/r/interestingasfuck/comments/1c0v0xq/',
};

test('the registry exposes exactly the seven supported platforms', () => {
  const platforms = getPlatforms();
  assert.equal(platforms.length, 7);
  assert.deepEqual(
    platforms.map((platform) => platform.id),
    ['youtube', 'facebook', 'instagram', 'tiktok', 'x', 'pinterest', 'reddit'],
  );
  for (const platform of platforms) {
    assert.equal(typeof platform.name, 'string');
    assert.equal(typeof platform.description, 'string');
    assert.ok(platform.exampleUrl.startsWith('https://'));
    assert.ok(platform.capabilities);
  }
  assert.equal(getPlatformById('reddit').name, 'Reddit');
  assert.equal(getPlatformById('nope'), null);
});

test('every documented example URL resolves to the correct adapter', () => {
  for (const [platformId, url] of Object.entries(SAMPLES)) {
    const service = detectPlatform(new URL(url));
    assert.equal(service.id, platformId, url);
  }
});

test('supported platform aliases are detected', () => {
  const aliases = [
    ['youtube', 'https://youtu.be/dQw4w9WgXcQ'],
    ['youtube', 'https://m.youtube.com/shorts/dQw4w9WgXcQ'],
    ['facebook', 'https://fb.watch/abc123/'],
    ['facebook', 'https://www.facebook.com/reel/1195289147628387'],
    ['facebook', 'https://www.facebook.com/photo?fbid=1234567890'],
    ['facebook', 'https://www.facebook.com/share/r/1BFLnQswKX/'],
    ['facebook', 'https://www.facebook.com/story.php?story_fbid=123456789&id=100000000000001'],
    ['facebook', 'https://www.facebook.com/permalink.php?story_fbid=pfbid0abc&id=100000000000001'],
    ['facebook', 'https://www.facebook.com/example/posts/1234567890'],
    ['facebook', 'https://mbasic.facebook.com/watch/?v=10153231379946729'],
    ['instagram', 'https://www.instagram.com/share/BAZafR1zaC'],
    ['instagram', 'https://www.instagram.com/share/reel/BARSSL4rTu'],
    ['instagram', 'https://www.instagram.com/share/p/BACiUUUYQV'],
    ['instagram', 'https://www.instagram.com/nasa/reel/C4Vw9JqLqgK/'],
    ['tiktok', 'https://vm.tiktok.com/ZMabc123/'],
    ['x', 'https://twitter.com/NASA/status/1778892190271553746'],
    ['pinterest', 'https://pin.it/abc123'],
    ['reddit', 'https://redd.it/abc123'],
  ];
  for (const [platformId, url] of aliases) {
    assert.equal(detectPlatform(new URL(url)).id, platformId, url);
  }
});

test('unsupported hosts are rejected with UNSUPPORTED_PLATFORM', () => {
  for (const url of ['https://vimeo.com/123456', 'https://example.com/video.mp4', 'https://notyoutube.com/watch?v=abc123']) {
    assert.throws(
      () => detectPlatform(new URL(url)),
      (error) => error.code === 'UNSUPPORTED_PLATFORM',
      url,
    );
  }
});

test('supported hosts with unsupported paths are rejected with INVALID_URL', () => {
  const invalidPaths = [
    'https://www.youtube.com/feed/subscriptions',
    'https://www.youtube.com/playlist?list=PL123',
    'https://www.youtube.com/gaming',
    'https://www.instagram.com/nasa/',
    'https://www.instagram.com/reels/audio/1234567890/',
    'https://www.facebook.com/example',
    'https://www.facebook.com/story.php',
    'https://www.facebook.com/permalink.php?story_fbid=',
    'https://www.facebook.com/groups/example/posts/1234567890',
    'https://x.com/NASA',
    'https://www.tiktok.com/@scout2015',
    'https://www.tiktok.com/foryou',
    'https://www.pinterest.com/search/pins/?q=cats',
    'https://www.pinterest.com/nasa',
    'https://www.reddit.com/r/interestingasfuck/',
    'https://www.reddit.com/user/spez',
  ];
  for (const url of invalidPaths) {
    assert.throws(
      () => detectPlatform(new URL(url)),
      (error) => error.code === 'INVALID_URL',
      url,
    );
  }
});

test('tracking query strings do not invalidate public media links', () => {
  const withTracking = [
    ['youtube', 'https://www.youtube.com/shorts/dQw4w9WgXcQ?si=abc123'],
    ['youtube', 'https://youtu.be/dQw4w9WgXcQ?si=abc123'],
    ['youtube', 'https://m.youtube.com/shorts/dQw4w9WgXcQ?feature=share'],
    ['youtube', 'https://www.youtube.com/live/dQw4w9WgXcQ?si=abc123'],
    ['facebook', 'https://fb.watch/abc123/?mibextid=abc123'],
    ['instagram', 'https://www.instagram.com/reel/C4Vw9JqLqgK/?igsh=abc123'],
    ['tiktok', 'https://vm.tiktok.com/ZMabc123/?k=1'],
    ['pinterest', 'https://pin.it/abc123?utm_source=copy'],
    ['reddit', 'https://redd.it/abc123?utm_name=abc123'],
  ];
  for (const [platformId, url] of withTracking) {
    assert.equal(detectPlatform(new URL(url)).id, platformId, url);
  }
});

test('share resolver follows safe redirects and refuses off-platform targets', async () => {
  const originalFetch = globalThis.fetch;
  const hosts = ['instagram.com', 'www.instagram.com'];
  const isMediaUrl = (url) => /^\/reel\/[A-Za-z0-9_-]+/.test(url.pathname);

  try {
    globalThis.fetch = async () =>
      new Response(null, {
        status: 302,
        headers: { location: 'https://www.instagram.com/reel/ABC123/' },
      });
    const resolved = await resolveShareUrl(
      new URL('https://www.instagram.com/share/reel/token'),
      { hosts, isMediaUrl },
    );
    assert.equal(resolved.pathname, '/reel/ABC123/');

    globalThis.fetch = async () =>
      new Response(null, {
        status: 302,
        headers: { location: 'http://127.0.0.1:3001/api/health' },
      });
    const blocked = await resolveShareUrl(
      new URL('https://www.instagram.com/share/reel/token'),
      { hosts, isMediaUrl },
    );
    assert.equal(blocked.pathname, '/share/reel/token');

    globalThis.fetch = async () => new Response(null, { status: 200 });
    const unresolved = await resolveShareUrl(
      new URL('https://www.instagram.com/share/reel/token'),
      { hosts, isMediaUrl },
    );
    assert.equal(unresolved.pathname, '/share/reel/token');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('adapter capabilities match the product promise', () => {
  const youtube = getPlatformById('youtube');
  assert.equal(youtube.capabilities.video, true);
  assert.equal(youtube.capabilities.audio, false);
  assert.equal(youtube.capabilities.images, false);

  const instagram = getPlatformById('instagram');
  assert.equal(instagram.capabilities.carousel, true);
  assert.equal(instagram.capabilities.images, true);

  const tiktok = getPlatformById('tiktok');
  assert.equal(tiktok.capabilities.watermark, true);
  assert.match(tiktok.note, /watermark/i);
});
