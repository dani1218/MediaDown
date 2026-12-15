import { createPlatformAdapter } from './adapterFactory.js';

export const youtubeService = createPlatformAdapter({
  id: 'youtube',
  name: 'YouTube',
  description: 'Public videos and Shorts, including HD and 4K streams when YouTube provides them.',
  accent: '#ff0033',
  hosts: [
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtu.be',
    'www.youtube-nocookie.com',
    'youtube-nocookie.com',
  ],
  pathPatterns: [
    /^\/watch\?(?:.*&)?v=[\w-]{6,}/,
    /^\/shorts\/[\w-]{6,}\/?$/,
    /^\/live\/[\w-]{6,}\/?$/,
    /^\/embed\/[\w-]{6,}\/?$/,
    /^\/[\w-]{6,}\/?$/, // youtu.be
  ],
  customValidate: (parsedUrl) => {
    // The single-segment pattern is a youtu.be short link. Reject channel,
    // feed, and marketing pages that happen to be one segment deep.
    if (!/^\/[\w-]{6,}\/?$/.test(parsedUrl.pathname)) return true;
    return parsedUrl.hostname.endsWith('youtu.be');
  },
  inspectPlaylist: false,
  supportsCarousel: false,
  capabilities: {
    video: true,
    images: false,
    carousel: false,
    audio: false,
    quality: 'Up to 4K where available',
    shorts: true,
  },
  exampleUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  note: 'Video download includes picture and sound. Audio-only extraction is intentionally not offered.',
  invalidUrlMessage: 'Paste a YouTube video, Shorts, live, or youtu.be link.',
  preferredContainer: 'mp4',
  filterVideoFormats: (formats) => formats.filter((formatItem) => formatItem.ext === 'mp4'),
});
