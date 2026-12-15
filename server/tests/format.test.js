import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMediaType,
  formatBytes,
  formatDuration,
  isImageFormat,
  isUsableVideoFormat,
  mediaKindFromExt,
  pickLargestThumbnail,
  qualityLabel,
  sanitizeFileName,
  sanitizeText,
} from '../utils/format.js';

test('formatDuration renders short and long durations', () => {
  assert.equal(formatDuration(0), null);
  assert.equal(formatDuration(-4), null);
  assert.equal(formatDuration('unknown'), null);
  assert.equal(formatDuration(5), '0:05');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3725), '1:02:05');
});

test('formatBytes renders human-readable sizes', () => {
  assert.equal(formatBytes(0), null);
  assert.equal(formatBytes(-1), null);
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1024), '1.00 KB');
  assert.equal(formatBytes(10 * 1024 * 1024), '10.0 MB');
  assert.equal(formatBytes(250 * 1024 * 1024), '250 MB');
});

test('qualityLabel describes common resolutions and frame rates', () => {
  assert.equal(qualityLabel(0), 'Original quality');
  assert.equal(qualityLabel(360), '360p');
  assert.equal(qualityLabel(720), '720p HD');
  assert.equal(qualityLabel(1080), '1080p Full HD');
  assert.equal(qualityLabel(1440), '1440p 2K');
  assert.equal(qualityLabel(2160), '2160p 4K');
  assert.equal(qualityLabel(4320), '4320p 8K');
  assert.equal(qualityLabel(1080, 60), '1080p Full HD · 60fps');
  assert.equal(qualityLabel(480, 60), '480p');
});

test('mediaKindFromExt separates images, audio, and video', () => {
  assert.equal(mediaKindFromExt('JPG'), 'image');
  assert.equal(mediaKindFromExt('webp'), 'image');
  assert.equal(mediaKindFromExt('m4a'), 'audio');
  assert.equal(mediaKindFromExt('mp3'), 'audio');
  assert.equal(mediaKindFromExt('mp4'), 'video');
  assert.equal(mediaKindFromExt(undefined), 'video');
});

test('isUsableVideoFormat rejects audio-only, DRM, image, and storyboard entries', () => {
  const video = { ext: 'mp4', vcodec: 'avc1', acodec: 'mp4a' };
  assert.equal(isUsableVideoFormat(video), true);
  assert.equal(isUsableVideoFormat({ ...video, vcodec: 'none' }), false);
  assert.equal(isUsableVideoFormat({ ...video, has_drm: true }), false);
  assert.equal(isUsableVideoFormat({ ...video, ext: 'm4a' }), false);
  assert.equal(isUsableVideoFormat({ ...video, format_note: 'storyboard' }), false);
  assert.equal(isUsableVideoFormat(null), false);
});

test('isImageFormat only matches image containers without video codecs', () => {
  assert.equal(isImageFormat({ ext: 'jpg' }), true);
  assert.equal(isImageFormat({ ext: 'png', vcodec: 'none' }), true);
  assert.equal(isImageFormat({ ext: 'mp4', vcodec: 'avc1' }), false);
  assert.equal(isImageFormat({ ext: 'jpg', vcodec: 'avc1' }), false);
});

test('sanitizeText collapses whitespace, strips control characters, and truncates', () => {
  assert.equal(sanitizeText('  Hello\n\nworld\t '), 'Hello world');
  assert.equal(sanitizeText('a\u0000b'), 'a b');
  assert.equal(sanitizeText(''), null);
  assert.equal(sanitizeText(null), null);
  const truncated = sanitizeText('x'.repeat(20), 10);
  assert.equal(truncated.length, 10);
  assert.ok(truncated.endsWith('…'));
});

test('sanitizeFileName removes unsafe characters and accents', () => {
  assert.equal(sanitizeFileName('  Café: /video?  '), 'Cafe video');
  assert.equal(sanitizeFileName('a<b>c|d'), 'abcd');
  assert.equal(sanitizeFileName(''), 'mediadown-download');
  assert.equal(sanitizeFileName('...'), 'mediadown-download');
});

test('pickLargestThumbnail prefers the largest candidate', () => {
  const raw = {
    thumbnail: 'https://example.com/small.jpg',
    thumbnails: [
      { url: 'https://example.com/medium.jpg', width: 640, height: 360 },
      { url: 'https://example.com/large.jpg', width: 1280, height: 720 },
    ],
  };
  assert.equal(pickLargestThumbnail(raw), 'https://example.com/large.jpg');
  assert.equal(pickLargestThumbnail({}), null);
});

test('buildMediaType chooses carousel, item, or fallback kinds', () => {
  assert.equal(buildMediaType([{ mediaType: 'image' }, { mediaType: 'video' }], 'video'), 'carousel');
  assert.equal(buildMediaType([{ mediaType: 'image' }], 'video'), 'image');
  assert.equal(buildMediaType([], 'video'), 'video');
});
