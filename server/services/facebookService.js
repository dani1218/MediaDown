import { createPlatformAdapter } from './adapterFactory.js';
import { resolveShareUrl } from './shareResolver.js';

const HOSTS = [
  'facebook.com',
  'www.facebook.com',
  'm.facebook.com',
  'mbasic.facebook.com',
  'touch.facebook.com',
  'web.facebook.com',
  'fb.watch',
  'www.fb.watch',
];

// Facebook answers share/redirect requests for its own crawler with a plain
// 302 to the canonical Reel or video, while a browser user agent is often
// served a login wall or a 400 page. Only the redirect target is used.
const CRAWLER_USER_AGENT =
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';

const MEDIA_PATH_PATTERNS = [
  /^\/watch(?:\/|\?|$)/,
  /^\/reels?\/[A-Za-z0-9_]+/,
  /^\/[^/]+\/reels?\/[A-Za-z0-9_]+/,
  /^\/(?:video\.php|video\/video\.php|video\/embed)/,
  /^\/[^/]+\/videos\/[A-Za-z0-9_]+/,
  /^\/share\/[A-Za-z0-9_-]+/,
  /^\/v\/[\d.]+/,
  /^\/r\/[A-Za-z0-9_-]+/,
  /^\/photo\.php/,
  /^\/[^/]+\/posts\/[A-Za-z0-9_]+/,
  /^\/story\.php/,
  /^\/permalink\.php/,
  /^\/[A-Za-z0-9_-]+\/?$/, // fb.watch short links
];

const WRAPPER_PATH = /^\/(?:share\/|r\/)/;

function isCanonicalMediaUrl(url) {
  const bare = url.pathname.replace(/\/+$/, '');
  if (bare === '/watch') {
    return Boolean(url.searchParams.get('v') || url.searchParams.get('video_id'));
  }
  if (WRAPPER_PATH.test(url.pathname)) return false;
  return MEDIA_PATH_PATTERNS.some((pattern) => pattern.test(`${url.pathname}${url.search}`));
}

/**
 * Facebook accepts /reels/<id> and /<user>/reels/<id> URLs for single Reels,
 * but the media engine only understands the canonical /reel/<id> form.
 */
function normalizeMediaPath(parsedUrl) {
  const match = parsedUrl.pathname.match(/^\/(?:[^/]+\/)?reels\/(\d+)\/?$/);
  if (!match) return parsedUrl;
  const normalized = new URL(parsedUrl.href);
  normalized.pathname = `/reel/${match[1]}`;
  return normalized;
}

export const facebookService = createPlatformAdapter({
  id: 'facebook',
  name: 'Facebook',
  description: 'Public Facebook videos, Reels, and shared clips in the qualities the platform exposes.',
  accent: '#1877f2',
  hosts: HOSTS,
  pathPatterns: MEDIA_PATH_PATTERNS,
  resolveUrl: async (parsedUrl) => {
    const normalized = normalizeMediaPath(parsedUrl);
    const isShortHost = normalized.hostname.endsWith('fb.watch');
    if (!isShortHost && !WRAPPER_PATH.test(normalized.pathname)) return normalized;
    // Facebook's app emits /share/r/, /share/v/, and fb.watch wrappers that
    // redirect to the canonical Reel or video. Resolve them before extraction.
    return resolveShareUrl(normalized, {
      hosts: HOSTS,
      isMediaUrl: isCanonicalMediaUrl,
      userAgent: CRAWLER_USER_AGENT,
    });
  },
  customValidate: (parsedUrl) => {
    const bare = parsedUrl.pathname.replace(/\/+$/, '');
    // Bare profile paths are not media links. Keep the short-link pattern
    // exclusive to fb.watch so facebook.com/<profile> stays invalid.
    if (parsedUrl.hostname.endsWith('fb.watch')) return true;
    if (bare === '/story.php' || bare === '/permalink.php') {
      return Boolean(parsedUrl.searchParams.get('story_fbid') || parsedUrl.searchParams.get('v'));
    }
    // photo.php only plays videos when a video id is present; plain photos
    // are intentionally not supported.
    if (bare === '/photo.php') {
      return Boolean(
        parsedUrl.searchParams.get('v') ||
          parsedUrl.searchParams.get('video_id') ||
          parsedUrl.searchParams.get('story_fbid'),
      );
    }
    const looksShort = /^\/[A-Za-z0-9_-]+$/.test(bare);
    return !looksShort || bare === '/watch';
  },
  inspectPlaylist: false,
  supportsCarousel: false,
  capabilities: {
    video: true,
    images: false,
    carousel: false,
    audio: false,
    quality: 'SD to Full HD where available',
    reels: true,
  },
  exampleUrl: 'https://www.facebook.com/watch/?v=10153231379946729',
  note: 'Only public videos are supported. Private, friends-only, group, and age-restricted posts cannot be processed.',
  invalidUrlMessage: 'Paste a public Facebook video, Reel, or watch link.',
  preferredContainer: 'mp4',
});
