import { createPlatformAdapter } from './adapterFactory.js';

export const twitterService = createPlatformAdapter({
  id: 'x',
  name: 'X (Twitter)',
  description: 'Public posts and videos from X, in the quality variants the platform supplies.',
  accent: '#0f1419',
  hosts: [
    'x.com',
    'www.x.com',
    'mobile.x.com',
    'twitter.com',
    'www.twitter.com',
    'mobile.twitter.com',
    'm.twitter.com',
  ],
  pathPatterns: [/^\/i\/web\/status\/\d+/, /^\/[A-Za-z0-9_]{1,15}\/status\/\d+/],
  inspectPlaylist: false,
  supportsCarousel: false,
  capabilities: {
    video: true,
    images: true,
    carousel: true,
    audio: false,
    quality: 'Source quality where available',
  },
  exampleUrl: 'https://x.com/NASA/status/1778892190271553746',
  note: 'Only public posts are supported. Protected accounts and age-restricted posts cannot be processed.',
  invalidUrlMessage: 'Paste a public X or Twitter post link.',
  preferredContainer: 'mp4',
});
