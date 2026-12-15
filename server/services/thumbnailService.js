import { config } from '../config/index.js';
import { assertSafeRemoteUrl, platformOrigin } from '../utils/url.js';
import { logger } from '../utils/logger.js';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function placeholderSvg(label = 'MediaDown') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" role="img" aria-label="Media preview unavailable">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1d1a35"/>
      <stop offset="0.52" stop-color="#3d2a72"/>
      <stop offset="1" stop-color="#1d3f7a"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#g)"/>
  <circle cx="640" cy="328" r="54" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="6"/>
  <path d="M625 302l44 26-44 26z" fill="rgba(255,255,255,.7)"/>
  <text x="640" y="428" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="28" fill="rgba(255,255,255,.62)">${label}</text>
</svg>`;
}

export function sendPlaceholder(res) {
  if (res.headersSent) {
    res.end();
    return;
  }
  res.status(200);
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(placeholderSvg());
}

export async function streamThumbnail(sourceUrl, platform, res) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.thumbnailTimeoutMs);
  let currentUrl = sourceUrl;

  try {
    for (let redirects = 0; redirects <= 2; redirects += 1) {
      await assertSafeRemoteUrl(currentUrl);

      const response = await fetch(currentUrl, {
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          Accept: 'image/avif,image/webp,image/jpeg,image/png,image/gif,image/*;q=0.8',
          Referer: platformOrigin(platform),
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        },
      });

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location');
        if (!location) throw new Error('Redirect without a location');
        currentUrl = new URL(location, currentUrl).href;
        continue;
      }

      if (!response.ok) throw new Error(`Upstream image returned ${response.status}`);

      const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
        throw new Error(`Unsupported image content type: ${contentType || 'unknown'}`);
      }

      const declaredLength = Number(response.headers.get('content-length') || 0);
      if (declaredLength > config.thumbnailMaxBytes) throw new Error('Image is too large');

      res.status(200);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");

      if (!response.body) {
        res.end();
        return;
      }

      const reader = response.body.getReader();
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > config.thumbnailMaxBytes) {
          controller.abort();
          throw new Error('Image exceeded size limit');
        }
        if (!res.write(Buffer.from(value))) {
          await new Promise((resolve) => res.once('drain', resolve));
        }
      }
      res.end();
      return;
    }
    throw new Error('Too many redirects');
  } catch (error) {
    if (!res.headersSent) {
      logger.warn('Thumbnail proxy fallback', { platform, message: error.message });
      sendPlaceholder(res);
    } else {
      res.end();
    }
  } finally {
    clearTimeout(timer);
  }
}
