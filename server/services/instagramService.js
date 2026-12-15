import { createPlatformAdapter } from './adapterFactory.js';
import { resolveShareUrl } from './shareResolver.js';

const HOSTS = ['instagram.com', 'www.instagram.com', 'm.instagram.com'];
const CANONICAL_PATH_PATTERNS = [
  /^\/(?:p|reel|reels(?!\/audio)|tv)\/[A-Za-z0-9_-]+/,
  /^\/[^/?#]+\/(?:p|reel|reels(?!\/audio)|tv)\/[A-Za-z0-9_-]+/,
];

export const instagramService = createPlatformAdapter({
  id: 'instagram',
  name: 'Instagram',
  description: 'Public posts, Reels, and carousels with individual or batch image downloads.',
  accent: '#e1306c',
  hosts: HOSTS,
  // Covers canonical /reel|/p|/tv links, profile-scoped links, and the
  // /share/<id>, /share/reel/<id>, /share/p/<id> wrappers the mobile app emits.
  pathPatterns: [
    ...CANONICAL_PATH_PATTERNS,
    /^\/share\/(?:(?:p|reel|reels(?!\/audio)|tv)\/)?[A-Za-z0-9_-]+/,
  ],
  resolveUrl: async (parsedUrl) => {
    if (!parsedUrl.pathname.startsWith('/share/')) return parsedUrl;
    return resolveShareUrl(parsedUrl, {
      hosts: HOSTS,
      isMediaUrl: (url) => CANONICAL_PATH_PATTERNS.some((pattern) => pattern.test(url.pathname)),
    });
  },
  inspectPlaylist: true,
  supportsCarousel: true,
  capabilities: {
    video: true,
    images: true,
    carousel: true,
    audio: false,
    quality: 'Source quality where available',
    reels: true,
  },
  exampleUrl: 'https://www.instagram.com/reel/C4Vw9JqLqgK/',
  note: 'MediaDown can only access public posts. Instagram may require sign-in for some content, in which case no download is offered.',
  invalidUrlMessage: 'Paste a public Instagram post, Reel, or TV link.',
  preferredContainer: 'mp4',
});
