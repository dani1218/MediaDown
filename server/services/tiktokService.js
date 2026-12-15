import { createPlatformAdapter } from './adapterFactory.js';

const isWatermarked = (formatItem) =>
  /watermark|download_addr/i.test(`${formatItem.format_id || ''} ${formatItem.format_note || ''}`);

export const tiktokService = createPlatformAdapter({
  id: 'tiktok',
  name: 'TikTok',
  description: 'Public TikTok videos in the platform’s original watermarked file when exposed.',
  accent: '#111111',
  hosts: [
    'tiktok.com',
    'www.tiktok.com',
    'm.tiktok.com',
    'vm.tiktok.com',
    'vt.tiktok.com',
  ],
  pathPatterns: [
    /^\/@[^/]+\/(?:video|photo)\/\d+/,
    /^\/t\/[A-Za-z0-9]+/,
    /^\/[A-Za-z0-9]+\/?$/, // vm.tiktok.com / vt.tiktok.com short links
  ],
  customValidate: (parsedUrl) => {
    // The single-segment pattern is a short link. Profile and feed pages such
    // as /foryou or /explore must not be treated as media links.
    if (!/^\/[A-Za-z0-9]+\/?$/.test(parsedUrl.pathname)) return true;
    return /^(?:vm|vt)\.tiktok\.com$/.test(parsedUrl.hostname);
  },
  inspectPlaylist: true,
  supportsCarousel: true,
  capabilities: {
    video: true,
    images: true,
    carousel: true,
    audio: false,
    quality: 'Platform-provided quality',
    watermark: true,
  },
  exampleUrl: 'https://www.tiktok.com/@scout2015/video/6718335390845095173',
  note: 'Watermarks and creator attribution are preserved. MediaDown does not remove TikTok watermarks.',
  invalidUrlMessage: 'Paste a public TikTok video, photo post, or short link.',
  preferredContainer: 'mp4',
  filterVideoFormats: (formats) => {
    const watermarked = formats.filter(isWatermarked);
    // Prefer the platform's original watermarked source. If the source is
    // genuinely unwatermarked, fall back to the formats TikTok returned.
    return watermarked.length ? watermarked : formats;
  },
});
