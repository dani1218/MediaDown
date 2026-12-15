import { createPlatformAdapter } from './adapterFactory.js';

export const pinterestService = createPlatformAdapter({
  id: 'pinterest',
  name: 'Pinterest',
  description: 'Public Pins with images and video previews, including original image resolutions.',
  accent: '#e60023',
  hosts: [
    'pinterest.com',
    'www.pinterest.com',
    'm.pinterest.com',
    'pin.it',
    'www.pin.it',
  ],
  pathPatterns: [/^\/pin\/\d+/, /^\/[A-Za-z0-9]+\/?$/],
  customValidate: (parsedUrl) => {
    // Only pin.it short links use the single-segment pattern. A bare
    // pinterest.com/<username> path is a profile, not a Pin.
    if (!/^\/[A-Za-z0-9]+\/?$/.test(parsedUrl.pathname)) return true;
    return /^(?:www\.)?pin\.it$/.test(parsedUrl.hostname);
  },
  inspectPlaylist: true,
  supportsCarousel: true,
  capabilities: {
    video: true,
    images: true,
    carousel: false,
    audio: false,
    quality: 'Original image and available video quality',
  },
  exampleUrl: 'https://www.pinterest.com/pin/1136455373769683/',
  note: 'Only public Pins are supported. Private boards and restricted Pins cannot be processed.',
  invalidUrlMessage: 'Paste a public Pinterest Pin link.',
  preferredContainer: 'mp4',
});
