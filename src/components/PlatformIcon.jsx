import { SiFacebook, SiInstagram, SiPinterest, SiReddit, SiTiktok, SiX, SiYoutube } from 'react-icons/si';
import { PLATFORM_MAP } from '../lib/platforms';

const ICONS = {
  youtube: SiYoutube,
  facebook: SiFacebook,
  instagram: SiInstagram,
  tiktok: SiTiktok,
  x: SiX,
  pinterest: SiPinterest,
  reddit: SiReddit,
};

export function PlatformIcon({ platform, size = 20, className = '', muted = false }) {
  const id = typeof platform === 'string' ? platform : platform?.id;
  const Icon = ICONS[id];
  if (!Icon) return null;
  const accent = PLATFORM_MAP[id]?.accent || 'currentColor';
  return (
    <span
      className={`platform-icon platform-icon-${id} ${muted ? 'is-muted' : ''} ${className}`.trim()}
      style={{ '--platform-accent': accent, width: size, height: size }}
      aria-hidden="true"
    >
      <Icon size={size} />
    </span>
  );
}

export function PlatformBadge({ platformId, label, subtle = false }) {
  const platform = PLATFORM_MAP[platformId];
  if (!platform) return null;
  return (
    <span
      className={`platform-badge ${subtle ? 'is-subtle' : ''} platform-badge-${platformId}`}
      style={{ '--platform-accent': platform.accent }}
    >
      <PlatformIcon platform={platformId} size={13} />
      {label || platform.name}
    </span>
  );
}
