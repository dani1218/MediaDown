const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif']);
const VIDEO_CONTAINERS = new Set(['mp4', 'webm', 'mov', 'm4v']);

export function formatDuration(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return null;
  const total = Math.round(value);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
    : `${minutes}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return null;
  if (value < 1024) return `${value} B`;
  const units = ['KB', 'MB', 'GB'];
  let size = value;
  let unit = -1;
  do {
    size /= 1024;
    unit += 1;
  } while (size >= 1024 && unit < units.length - 1);
  const decimals = size >= 100 ? 0 : size >= 10 ? 1 : 2;
  return `${size.toFixed(decimals)} ${units[unit]}`;
}

export function qualityLabel(height, fps) {
  const h = Number(height);
  const frameRate = Number(fps);
  if (!Number.isFinite(h) || h <= 0) return 'Original quality';
  let label;
  if (h >= 4320) label = '4320p 8K';
  else if (h >= 2160) label = '2160p 4K';
  else if (h >= 1440) label = '1440p 2K';
  else if (h >= 1080) label = '1080p Full HD';
  else if (h >= 720) label = '720p HD';
  else if (h >= 480) label = '480p';
  else if (h >= 360) label = '360p';
  else if (h >= 240) label = '240p';
  else label = `${h}p`;
  if (Number.isFinite(frameRate) && frameRate >= 50 && h >= 720) {
    return `${label} · ${Math.round(frameRate)}fps`;
  }
  return label;
}

export function mediaKindFromExt(ext) {
  const normalized = String(ext || '').toLowerCase();
  if (IMAGE_EXTENSIONS.has(normalized)) return 'image';
  if (normalized === 'mp3' || normalized === 'm4a' || normalized === 'opus' || normalized === 'wav') {
    return 'audio';
  }
  return 'video';
}

export function isImageFormat(formatItem) {
  return (
    mediaKindFromExt(formatItem.ext) === 'image' &&
    (!formatItem.vcodec || formatItem.vcodec === 'none')
  );
}

export function isUsableVideoFormat(formatItem) {
  if (!formatItem || formatItem.has_drm) return false;
  const ext = String(formatItem.ext || '').toLowerCase();
  if (!VIDEO_CONTAINERS.has(ext)) return false;
  if (!formatItem.vcodec || formatItem.vcodec === 'none') return false;
  if (formatItem.protocol === 'mhtml' || formatItem.format_note === 'storyboard') return false;
  return true;
}

export function sanitizeText(value, maxLength = 200) {
  if (typeof value !== 'string') return null;
  const clean = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return null;
  return clean.length > maxLength ? `${clean.slice(0, maxLength - 1)}…` : clean;
}

export function sanitizeFileName(value, fallback = 'mediadown-download') {
  if (typeof value !== 'string') return fallback;
  const clean = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  if (!clean) return fallback;
  return clean.slice(0, 120);
}

export function pickLargestThumbnail(raw) {
  const candidates = [];
  if (raw?.thumbnail) candidates.push({ url: raw.thumbnail, width: raw.thumbnail_width, height: raw.thumbnail_height });
  if (Array.isArray(raw?.thumbnails)) {
    for (const thumb of raw.thumbnails) {
      if (thumb?.url) candidates.push(thumb);
    }
  }
  candidates.sort((a, b) => {
    const aSize = (Number(a.width) || 0) * (Number(a.height) || 0);
    const bSize = (Number(b.width) || 0) * (Number(b.height) || 0);
    return bSize - aSize;
  });
  return candidates[0]?.url || null;
}

export function buildMediaType(entries, singleKind) {
  if (entries.length > 1) return 'carousel';
  if (entries.length === 1) return entries[0].mediaType;
  return singleKind;
}

export { IMAGE_EXTENSIONS, VIDEO_CONTAINERS };
