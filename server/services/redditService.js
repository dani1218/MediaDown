import { createPlatformAdapter } from './adapterFactory.js';

export const redditService = createPlatformAdapter({
  id: 'reddit',
  name: 'Reddit',
  description: 'Public Reddit videos and images, including gallery posts and native media.',
  accent: '#ff4500',
  hosts: [
    'reddit.com',
    'www.reddit.com',
    'old.reddit.com',
    'new.reddit.com',
    'm.reddit.com',
    'redd.it',
    'www.redd.it',
  ],
  pathPatterns: [
    /^\/(?:r|u|user)\/[^/]+\/comments\/[A-Za-z0-9]+/,
    /^\/r\/[^/]+\/s\/[A-Za-z0-9]+/,
    /^\/gallery\/[A-Za-z0-9]+/,
    /^\/[A-Za-z0-9]+\/?$/, // redd.it short links
  ],
  customValidate: (parsedUrl) => {
    // The single-segment pattern is a redd.it short link. Subreddit and
    // account pages on reddit.com must not be accepted as media links.
    if (!/^\/[A-Za-z0-9]+\/?$/.test(parsedUrl.pathname)) return true;
    return /^(?:www\.)?redd\.it$/.test(parsedUrl.hostname);
  },
  inspectPlaylist: true,
  supportsCarousel: true,
  capabilities: {
    video: true,
    images: true,
    carousel: true,
    audio: false,
    quality: 'Source quality where available',
  },
  exampleUrl: 'https://www.reddit.com/r/interestingasfuck/comments/1c0v0xq/',
  note: 'Only public Reddit posts are supported. NSFW, quarantined, and private subreddit content is not processed.',
  invalidUrlMessage: 'Paste a public Reddit post or redd.it link.',
  preferredContainer: 'mp4',
});
