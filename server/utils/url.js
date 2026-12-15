import dns from 'node:dns/promises';
import net from 'node:net';
import { invalidUrl } from './errors.js';

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

// IPv6 ranges that must never be reached by the thumbnail proxy. This covers
// loopback, unique-local, link-local, multicast, documentation, transition
// mechanisms, and IPv4-mapped addresses (which could otherwise smuggle a
// private IPv4 destination past a simple string prefix check).
const BLOCKED_IPV6 = new net.BlockList();
BLOCKED_IPV6.addSubnet('::', 96, 'ipv6');
BLOCKED_IPV6.addSubnet('::ffff:0:0', 96, 'ipv6');
BLOCKED_IPV6.addSubnet('64:ff9b::', 96, 'ipv6');
BLOCKED_IPV6.addSubnet('64:ff9b:1::', 48, 'ipv6');
BLOCKED_IPV6.addSubnet('2001:db8::', 32, 'ipv6');
BLOCKED_IPV6.addSubnet('2002::', 16, 'ipv6');
BLOCKED_IPV6.addSubnet('fc00::', 7, 'ipv6');
BLOCKED_IPV6.addSubnet('fe80::', 10, 'ipv6');
BLOCKED_IPV6.addSubnet('ff00::', 8, 'ipv6');

export function normalizeInputUrl(rawUrl) {
  if (typeof rawUrl !== 'string') throw invalidUrl();
  const trimmed = rawUrl.trim();

  if (!trimmed || trimmed.length > 2048 || CONTROL_CHARACTERS.test(trimmed)) {
    throw invalidUrl();
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw invalidUrl();
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw invalidUrl();
  if (parsed.username || parsed.password) throw invalidUrl();
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') throw invalidUrl();

  // Normalize to HTTPS for all supported platforms, and discard fragments.
  parsed.protocol = 'https:';
  parsed.hash = '';
  if ((parsed.port === '80' && parsed.protocol === 'https:') || parsed.port === '443') {
    parsed.port = '';
  }

  return parsed;
}

export function hostMatches(hostname, allowedHosts) {
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return allowedHosts.includes(normalized);
}

export function isPrivateIp(address) {
  if (!net.isIP(address)) return true;
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }

  return BLOCKED_IPV6.check(address, 'ipv6');
}

export async function assertSafeRemoteUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid remote media URL');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Unsupported remote protocol');
  }
  if (parsed.username || parsed.password) throw new Error('Remote URL credentials are not allowed');
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Remote URL port is not allowed');
  }

  const addresses = await dns.lookup(parsed.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateIp(address))) {
    throw new Error('Remote URL resolves to a private address');
  }

  return parsed;
}

export function platformOrigin(platform) {
  const origins = {
    youtube: 'https://www.youtube.com/',
    facebook: 'https://www.facebook.com/',
    instagram: 'https://www.instagram.com/',
    tiktok: 'https://www.tiktok.com/',
    x: 'https://x.com/',
    pinterest: 'https://www.pinterest.com/',
    reddit: 'https://www.reddit.com/',
  };
  return origins[platform] || 'https://example.com/';
}
