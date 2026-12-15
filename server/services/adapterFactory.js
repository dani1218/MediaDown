import { config } from '../config/index.js';
import { inspectMedia } from './ytdlpEngine.js';
import {
  formatBytes,
  formatDuration,
  isImageFormat,
  isUsableVideoFormat,
  mediaKindFromExt,
  pickLargestThumbnail,
  qualityLabel,
  sanitizeText,
} from '../utils/format.js';
import { hostMatches } from '../utils/url.js';
import { AppError, invalidUrl, unsupportedPlatform } from '../utils/errors.js';

function chooseBestFormat(formats) {
  return [...formats].sort((a, b) => {
    const aScore =
      (mediaKindFromExt(a.ext) === 'video' ? 10_000 : 0) +
      (a.acodec && a.acodec !== 'none' ? 5_000 : 0) +
      (/^avc|h264/i.test(a.vcodec || '') ? 1_000 : 0) +
      (Number(a.tbr) || 0);
    const bScore =
      (mediaKindFromExt(b.ext) === 'video' ? 10_000 : 0) +
      (b.acodec && b.acodec !== 'none' ? 5_000 : 0) +
      (/^avc|h264/i.test(b.vcodec || '') ? 1_000 : 0) +
      (Number(b.tbr) || 0);
    return bScore - aScore;
  })[0];
}

function findAudioSize(raw) {
  const candidates = (Array.isArray(raw.formats) ? raw.formats : [])
    .filter((item) => item.vcodec === 'none' && item.acodec && item.acodec !== 'none')
    .map((item) => Number(item.filesize || item.filesize_approx || 0))
    .filter((size) => size > 0);
  return candidates.length ? Math.min(...candidates) : 0;
}

export function buildFormatOptions(raw, adapter) {
  const allFormats = Array.isArray(raw.formats) ? raw.formats : [];
  let candidates = allFormats.filter(isUsableVideoFormat);

  if (adapter.filterVideoFormats) {
    candidates = adapter.filterVideoFormats(candidates, raw);
  }

  if (!candidates.length) return [];

  const byHeight = new Map();
  for (const formatItem of candidates) {
    const height = Number(formatItem.height) || 0;
    const width = Number(formatItem.width) || 0;
    const key = height > 0 ? `${height}` : `original-${formatItem.format_id}`;
    const existing = byHeight.get(key);
    if (!existing || chooseBestFormat([existing, formatItem]) === formatItem) {
      byHeight.set(key, formatItem);
    }
  }

  const audioSize = findAudioSize(raw);
  const targetExt = adapter.preferredContainer || 'mp4';

  return [...byHeight.values()]
    .map((formatItem) => {
      const height = Number(formatItem.height) || 0;
      const width = Number(formatItem.width) || 0;
      const fps = Number(formatItem.fps) || null;
      const hasAudio = Boolean(formatItem.acodec && formatItem.acodec !== 'none');
      const sourceExt = String(formatItem.ext || 'mp4').toLowerCase();
      const ext = sourceExt === 'webm' ? 'webm' : targetExt;
      const size = Number(formatItem.filesize || formatItem.filesize_approx || 0);
      const estimatedSize = size > 0 ? size + (hasAudio ? 0 : audioSize) : null;

      return {
        id: `fmt:${formatItem.format_id}`,
        quality: qualityLabel(height, fps),
        label:
          height > 0
            ? qualityLabel(height, fps)
            : formatItem.format_note
              ? sanitizeText(formatItem.format_note, 40)
              : 'Original quality',
        format: ext,
        kind: 'video',
        height: height || null,
        width: width || null,
        fps,
        fileSize: estimatedSize || null,
        fileSizeLabel: formatBytes(estimatedSize),
        audio: hasAudio ? 'included' : 'merged',
        downloadAvailable: true,
      };
    })
    .sort((a, b) => (b.height || 0) - (a.height || 0))
    .slice(0, 12);
}

function getEntries(raw) {
  if (!Array.isArray(raw?.entries)) return [];
  return raw.entries
    .filter((entry) => entry && typeof entry === 'object')
    .slice(0, config.maxPlaylistItems);
}

function entryMediaKind(entry) {
  if (Array.isArray(entry.formats)) {
    if (entry.formats.some(isUsableVideoFormat)) return 'video';
    if (entry.formats.some(isImageFormat)) return 'image';
  }
  if (isImageFormat(entry) || mediaKindFromExt(entry.ext) === 'image') return 'image';
  return 'video';
}

function safeThumbnail(raw, entries) {
  const direct = pickLargestThumbnail(raw);
  if (direct) return direct;
  for (const entry of entries) {
    const thumb = pickLargestThumbnail(entry);
    if (thumb) return thumb;
  }
  return null;
}

function singleMediaKind(raw) {
  if (isImageFormat(raw) || (mediaKindFromExt(raw.ext) === 'image' && !Array.isArray(raw.formats))) {
    return 'image';
  }
  if (Array.isArray(raw.formats)) {
    if (raw.formats.some(isUsableVideoFormat)) return 'video';
    if (raw.formats.some(isImageFormat)) return 'image';
  }
  if (mediaKindFromExt(raw.ext) === 'image') return 'image';
  return 'video';
}

export function normalizeMetadata(raw, adapter) {
  if (!raw || typeof raw !== 'object') {
    throw new AppError(502, 'PROVIDER_ERROR', 'The platform returned no usable metadata.');
  }

  const entries = getEntries(raw);
  const rawKind = singleMediaKind(raw);
  let mediaType = rawKind;
  let formats = [];

  if (entries.length > 1) {
    mediaType = 'carousel';
  } else if (entries.length === 1) {
    mediaType = entryMediaKind(entries[0]);
    rawKind = mediaType;
  } else if (rawKind === 'video') {
    formats = buildFormatOptions(raw, adapter);
    if (!formats.length) {
      throw new AppError(
        422,
        'NO_MEDIA',
        'No downloadable video formats were found. The platform may only provide this media through its own app.',
      );
    }
  }

  const items = [];
  const itemThumbnails = [];

  if (mediaType === 'carousel') {
    entries.forEach((entry, index) => {
      const kind = entryMediaKind(entry);
      const thumbnail = pickLargestThumbnail(entry);
      itemThumbnails.push(thumbnail || null);
      items.push({
        id: `item:${index}`,
        index,
        mediaType: kind,
        title: sanitizeText(entry.title || `Item ${index + 1}`, 160),
        duration: formatDuration(entry.duration),
        width: Number(entry.width) || null,
        height: Number(entry.height) || null,
        format: kind === 'image' ? sanitizeText(entry.ext || 'jpg', 8) : 'mp4',
        downloadAvailable: true,
      });
    });
  } else if (mediaType === 'image') {
    const thumbnail = safeThumbnail(raw, entries);
    itemThumbnails.push(thumbnail || null);
    items.push({
      id: 'item:0',
      index: 0,
      mediaType: 'image',
      title: sanitizeText(raw.title || 'Public image', 160),
      duration: null,
      width: Number(raw.width) || null,
      height: Number(raw.height) || null,
      format: sanitizeText(raw.ext || 'jpg', 8),
      downloadAvailable: true,
    });
  }

  const cover = safeThumbnail(raw, entries);
  const title = sanitizeText(raw.title || raw.description || raw.id, 180) || 'Untitled public media';
  const durationSeconds = Number(raw.duration) || entries.find((entry) => entry.duration)?.duration || null;
  const author = sanitizeText(
    raw.uploader || raw.channel || raw.creator || raw.uploader_id || raw.author,
    100,
  );

  const notes = [...(adapter.notes || [])];
  if (adapter.id === 'tiktok' && mediaType === 'video') {
    notes.unshift('MediaDown uses TikTok’s watermarked source file when the platform exposes one.');
  }

  return {
    title,
    author,
    description: sanitizeText(raw.description, 420),
    duration: formatDuration(durationSeconds),
    durationSeconds: durationSeconds ? Math.round(Number(durationSeconds)) : null,
    mediaType,
    thumbnailSource: cover,
    itemThumbnails,
    formats,
    items,
    note: notes.join(' '),
    platformNote: adapter.note || null,
    itemCount: items.length,
    sourceExt: raw.ext || null,
  };
}

export function createPlatformAdapter(definition) {
  const adapter = {
    supportsCarousel: true,
    inspectPlaylist: true,
    ...definition,
  };

  adapter.matches = (parsedUrl) => hostMatches(parsedUrl.hostname, adapter.hosts);

  adapter.validate = (parsedUrl) => {
    if (!adapter.matches(parsedUrl)) {
      throw unsupportedPlatform(`MediaDown does not support ${parsedUrl.hostname} links yet.`);
    }
    if (adapter.customValidate && !adapter.customValidate(parsedUrl)) {
      throw invalidUrl(adapter.invalidUrlMessage || `That is not a supported ${adapter.name} media link.`);
    }
    // Match both the full path + query and the bare path. Some formats (for
    // example YouTube's /watch?v=...) require the query, while path-only media
    // links such as youtu.be/<id>, /shorts/<id>, pin.it/<id>, or redd.it/<id>
    // must still work when the app appends tracking parameters like ?si=... .
    const candidate = `${parsedUrl.pathname}${parsedUrl.search}`;
    if (
      adapter.pathPatterns &&
      !adapter.pathPatterns.some(
        (pattern) => pattern.test(candidate) || pattern.test(parsedUrl.pathname),
      )
    ) {
      throw invalidUrl(adapter.invalidUrlMessage || `That is not a supported ${adapter.name} media link.`);
    }
    return parsedUrl;
  };

  adapter.analyze = async (parsedUrl) => {
    const target = adapter.resolveUrl ? await adapter.resolveUrl(parsedUrl) : parsedUrl;
    const raw = await inspectMedia(target.href, {
      noPlaylist: !adapter.inspectPlaylist,
      maxPlaylistItems: config.maxPlaylistItems,
    });
    return { ...normalizeMetadata(raw, adapter), resolvedUrl: target.href };
  };

  adapter.publicInfo = () => ({
    id: adapter.id,
    name: adapter.name,
    description: adapter.description,
    capabilities: adapter.capabilities,
    note: adapter.note,
    exampleUrl: adapter.exampleUrl,
    accent: adapter.accent,
  });

  return adapter;
}
