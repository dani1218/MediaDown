export const PLATFORM_LIST = [
  {
    id: 'youtube',
    name: 'YouTube',
    shortName: 'YouTube',
    tagline: 'Videos & Shorts',
    description: 'Public videos and Shorts in the HD and 4K formats YouTube provides.',
    accent: '#ff0033',
    features: ['Videos', 'Shorts', 'Up to 4K'],
    example: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    placeholder: 'Paste a YouTube video or Shorts link',
    note: 'Video download includes picture and sound. Audio-only extraction is not offered.',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    shortName: 'Facebook',
    tagline: 'Public videos',
    description: 'Public videos, Reels, and shared clips in the qualities Facebook exposes.',
    accent: '#1877f2',
    features: ['Videos', 'Reels', 'Watch links'],
    example: 'https://www.facebook.com/watch/?v=10153231379946729',
    placeholder: 'Paste a public Facebook video link',
    note: 'Private, friends-only, group, and age-restricted posts are not supported.',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    shortName: 'Instagram',
    tagline: 'Posts & carousels',
    description: 'Public posts, Reels, and carousels with individual or batch downloads.',
    accent: '#e1306c',
    features: ['Reels', 'Images', 'Carousels'],
    example: 'https://www.instagram.com/reel/C4Vw9JqLqgK/',
    placeholder: 'Paste a public Instagram post or Reel link',
    note: 'Only public posts are accessible. Some content may require sign-in and cannot be downloaded.',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    shortName: 'TikTok',
    tagline: 'Original watermark',
    description: 'Public videos with the creator’s original watermark preserved when available.',
    accent: '#111111',
    features: ['Videos', 'Watermark kept', 'Thumbnail preview'],
    example: 'https://www.tiktok.com/@scout2015/video/6718335390845095173',
    placeholder: 'Paste a public TikTok video link',
    note: 'Watermarks and creator attribution are preserved. Watermarks are never removed.',
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    shortName: 'X',
    tagline: 'Posts & videos',
    description: 'Public videos and images from X posts in the available source qualities.',
    accent: '#0f1419',
    features: ['Videos', 'Images', 'Public posts'],
    example: 'https://x.com/NASA/status/1778892190271553746',
    placeholder: 'Paste a public X or Twitter post link',
    note: 'Protected accounts and age-restricted posts cannot be processed.',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    shortName: 'Pinterest',
    tagline: 'Images & video Pins',
    description: 'Public image and video Pins, including original image resolutions.',
    accent: '#e60023',
    features: ['Images', 'Video Pins', 'Original size'],
    example: 'https://www.pinterest.com/pin/1136455373769683/',
    placeholder: 'Paste a public Pinterest Pin link',
    note: 'Private boards and restricted Pins are not supported.',
  },
  {
    id: 'reddit',
    name: 'Reddit',
    shortName: 'Reddit',
    tagline: 'Videos & galleries',
    description: 'Public Reddit videos, native images, and gallery posts.',
    accent: '#ff4500',
    features: ['Videos', 'Galleries', 'Native images'],
    example: 'https://www.reddit.com/r/interestingasfuck/comments/1c0v0xq/',
    placeholder: 'Paste a public Reddit post link',
    note: 'NSFW, quarantined, and private subreddit content is not processed.',
  },
];

export const PLATFORM_MAP = Object.fromEntries(PLATFORM_LIST.map((platform) => [platform.id, platform]));

const HOSTS = {
  youtube: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'youtube-nocookie.com', 'www.youtube-nocookie.com'],
  facebook: ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'mbasic.facebook.com', 'touch.facebook.com', 'web.facebook.com', 'fb.watch', 'www.fb.watch'],
  instagram: ['instagram.com', 'www.instagram.com', 'm.instagram.com'],
  tiktok: ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com'],
  x: ['x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com', 'm.twitter.com'],
  pinterest: ['pinterest.com', 'www.pinterest.com', 'm.pinterest.com', 'pin.it', 'www.pin.it'],
  reddit: ['reddit.com', 'www.reddit.com', 'old.reddit.com', 'new.reddit.com', 'm.reddit.com', 'redd.it', 'www.redd.it'],
};

export function normalizeInputUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+[/?#]/i.test(trimmed) || /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function detectPlatform(value) {
  const normalized = normalizeInputUrl(value);
  if (!normalized) return null;
  try {
    const url = new URL(normalized);
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    for (const [platformId, hosts] of Object.entries(HOSTS)) {
      if (hosts.includes(host)) return platformId;
    }
    return null;
  } catch {
    return null;
  }
}

export function platformFor(value) {
  const id = detectPlatform(value);
  return id ? PLATFORM_MAP[id] : null;
}
