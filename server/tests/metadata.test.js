import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFormatOptions, normalizeMetadata } from '../services/adapterFactory.js';
import { instagramService } from '../services/instagramService.js';
import { youtubeService } from '../services/youtubeService.js';

const VIDEO_RAW = {
  title: 'Example public video',
  uploader: 'Example creator',
  duration: 212.4,
  thumbnail: 'https://example.com/cover.jpg',
  formats: [
    { format_id: '137', ext: 'mp4', vcodec: 'avc1.640028', acodec: 'none', height: 1080, width: 1920, fps: 30, filesize: 50_000_000 },
    { format_id: '22', ext: 'mp4', vcodec: 'avc1.64001F', acodec: 'mp4a.40.2', height: 720, width: 1280, fps: 30, filesize: 20_000_000 },
    { format_id: '18', ext: 'mp4', vcodec: 'avc1.42001E', acodec: 'mp4a.40.2', height: 360, width: 640, fps: 30, filesize: 8_000_000 },
    { format_id: '140', ext: 'm4a', vcodec: 'none', acodec: 'mp4a.40.2', filesize: 1_000_000 },
    { format_id: 'sb0', ext: 'mhtml', vcodec: 'none', acodec: 'none', format_note: 'storyboard' },
  ],
};

test('buildFormatOptions keeps usable MP4 qualities, dedupes by height, and estimates audio muxing', () => {
  const formats = buildFormatOptions(VIDEO_RAW, youtubeService);
  assert.equal(formats.length, 3);
  assert.deepEqual(
    formats.map((format) => format.height),
    [1080, 720, 360],
  );
  assert.equal(formats[0].id, 'fmt:137');
  assert.equal(formats[0].audio, 'merged');
  assert.equal(formats[0].fileSize, 51_000_000);
  assert.equal(formats[0].format, 'mp4');
  assert.equal(formats[1].audio, 'included');
  assert.equal(formats[1].fileSize, 20_000_000);
});

test('buildFormatOptions returns an empty list when no usable video exists', () => {
  const formats = buildFormatOptions(
    { formats: [{ format_id: '140', ext: 'm4a', vcodec: 'none', acodec: 'mp4a' }] },
    youtubeService,
  );
  assert.deepEqual(formats, []);
});

test('normalizeMetadata produces a complete video analysis', () => {
  const analysis = normalizeMetadata(VIDEO_RAW, youtubeService);
  assert.equal(analysis.mediaType, 'video');
  assert.equal(analysis.title, 'Example public video');
  assert.equal(analysis.author, 'Example creator');
  assert.equal(analysis.duration, '3:32');
  assert.equal(analysis.durationSeconds, 212);
  assert.equal(analysis.thumbnailSource, 'https://example.com/cover.jpg');
  assert.equal(analysis.itemCount, 0);
  assert.equal(analysis.formats.length, 3);
  assert.match(analysis.platformNote, /audio-only/i);
});

test('normalizeMetadata builds carousel items from playlist entries', () => {
  const raw = {
    title: 'A public carousel',
    entries: [
      {
        title: 'First image',
        ext: 'jpg',
        width: 1080,
        height: 1350,
        thumbnails: [{ url: 'https://example.com/one.jpg', width: 1080, height: 1350 }],
      },
      {
        title: 'Second video',
        ext: 'mp4',
        duration: 12,
        formats: [
          { format_id: 'hls-720', ext: 'mp4', vcodec: 'avc1', acodec: 'mp4a', height: 720, width: 1280 },
        ],
        thumbnails: [{ url: 'https://example.com/two.jpg', width: 720, height: 1280 }],
      },
    ],
  };

  const analysis = normalizeMetadata(raw, instagramService);
  assert.equal(analysis.mediaType, 'carousel');
  assert.equal(analysis.itemCount, 2);
  assert.equal(analysis.items[0].id, 'item:0');
  assert.equal(analysis.items[0].mediaType, 'image');
  assert.equal(analysis.items[1].mediaType, 'video');
  assert.equal(analysis.items[1].duration, '0:12');
  assert.equal(analysis.itemThumbnails[0], 'https://example.com/one.jpg');
  assert.equal(analysis.itemThumbnails[1], 'https://example.com/two.jpg');
});

test('normalizeMetadata recognizes a single public image', () => {
  const raw = {
    title: 'A public image',
    ext: 'jpg',
    width: 1080,
    height: 1350,
    thumbnail: 'https://example.com/image.jpg',
  };
  const analysis = normalizeMetadata(raw, instagramService);
  assert.equal(analysis.mediaType, 'image');
  assert.equal(analysis.itemCount, 1);
  assert.equal(analysis.items[0].mediaType, 'image');
  assert.equal(analysis.items[0].format, 'jpg');
  assert.equal(analysis.formats.length, 0);
});

test('normalizeMetadata rejects invalid or media-less metadata', () => {
  assert.throws(
    () => normalizeMetadata(null, youtubeService),
    (error) => error.code === 'PROVIDER_ERROR',
  );
  assert.throws(
    () => normalizeMetadata({ title: 'No formats', formats: [] }, youtubeService),
    (error) => error.code === 'NO_MEDIA',
  );
});
