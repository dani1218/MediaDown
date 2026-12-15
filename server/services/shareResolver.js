import { hostMatches } from '../utils/url.js';

const MAX_REDIRECTS = 4;
const REDIRECT_TIMEOUT_MS = 8000;
const DEFAULT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/**
 * Follow the redirect chain of a platform share link (for example an
 * Instagram /share/reel/ wrapper, a Facebook /share/r/ wrapper, or fb.watch)
 * until it reaches a canonical post URL.
 *
 * Redirects are followed manually and only to explicitly allowed hosts, so a
 * platform-controlled redirect cannot be used to reach an internal address.
 * Returns the original URL when no safe, recognized media URL is reached;
 * otherwise returns the last recognized media URL seen in the chain, even if
 * a later redirect (login wall, app store, error page) leaves the media path.
 */
export async function resolveShareUrl(
  parsedUrl,
  { hosts, isMediaUrl, userAgent = DEFAULT_USER_AGENT, maxRedirects = MAX_REDIRECTS },
) {
  if (!hosts || !hostMatches(parsedUrl.hostname, hosts)) return parsedUrl;

  let current = parsedUrl;
  let lastMediaUrl = isMediaUrl?.(parsedUrl) ? parsedUrl : null;
  const visited = new Set([parsedUrl.href]);

  for (let hops = 0; hops < maxRedirects; hops += 1) {
    let response;
    try {
      response = await fetch(current.href, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'user-agent': userAgent,
          accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'accept-language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(REDIRECT_TIMEOUT_MS),
      });
    } catch {
      return lastMediaUrl || parsedUrl;
    }

    const location = response.headers.get('location');
    // Do not buffer share landing pages; only the redirect target is needed.
    try {
      await response.body?.cancel();
    } catch {
      // The body may already be closed.
    }

    if (!location) break;

    let next;
    try {
      next = new URL(location, current);
    } catch {
      break;
    }

    if (!['http:', 'https:'].includes(next.protocol)) break;
    if (next.username || next.password) break;
    if (!hostMatches(next.hostname, hosts)) break;

    next.protocol = 'https:';
    next.hash = '';
    if (visited.has(next.href)) break;
    visited.add(next.href);

    current = next;
    if (isMediaUrl?.(current)) lastMediaUrl = current;
  }

  return lastMediaUrl || parsedUrl;
}
