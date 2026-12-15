# MediaDown

MediaDown is a self-hosted, all-in-one downloader for **public** social media content. It pairs a React single-page app with an Express API and uses [yt-dlp](https://github.com/yt-dlp/yt-dlp) plus FFmpeg as the real media engine.

Supported platforms: **YouTube, Facebook, Instagram, TikTok, X (Twitter), Pinterest, and Reddit.**

> MediaDown only works with publicly accessible media. It does not bypass logins, paywalls, DRM, age gates, region locks, or other access controls. Watermarks and creator attribution are preserved. Only download content you have the right to use.

---

## Features

- **One universal input** — paste any supported link and the platform is detected automatically.
- **Real metadata previews** — title, creator, duration, cover image, media type, and available qualities.
- **Real downloads** — video with picture and sound, single images, carousel items, and ZIP “Download All”.
- **Quality selection** — deduplicated MP4 qualities from the platform, with merged audio when needed.
- **Asynchronous jobs** — analysis is fast; downloads run in a background queue with progress, cancellation by expiry, and clear failure states.
- **Streaming delivery** — prepared files are streamed from short-lived storage using signed, per-job tokens. Nothing is faked or bundled as a placeholder.
- **Platform-aware adapters** — each platform has its own URL rules, metadata normalization, and format policy.
- **Watermark preservation** — TikTok prefers the platform’s watermarked source when it is available; no watermark removal is offered.
- **Premium responsive UI** — light/dark themes, local fonts, accessible components, drag-and-drop, paste, toasts, recent history, FAQ, and platform cards.
- **Security hardening** — strict URL validation, host allowlists, SSRF checks, request size limits, rate limits, CSP, CORS, safe file names, and temporary-file cleanup.
- **Self-contained production build** — the Express server serves both the API and the built SPA from one process.

## How it works

```
Browser (React SPA)
   │  POST /api/download/analyze
   ▼
Express API ── platform adapter ── URL validation + host allowlist
   │                                  │
   │                                  ▼
   │                             yt-dlp metadata
   │  analysisId + formats/items
   ▼
Browser
   │  POST /api/download/start
   ▼
Job queue ── yt-dlp + FFmpeg ── temporary file ── optional ZIP
   │
   │  GET /api/download/jobs/:jobId   (progress)
   │  GET /api/download/file/:jobId?token=… (stream)
   ▼
Browser saves the file
```

Analyses and jobs are held in memory with short TTLs. Temporary media is written under `.tmp/mediadown` by default and removed when a job expires or the server restarts.

## Requirements

- **Node.js 18.17+** (developed and tested on Node 18.20)
- **yt-dlp** available on `PATH` (or configured with `YTDLP_PATH`)
- **FFmpeg** available on `PATH` (or configured with `FFMPEG_PATH`)
- A network connection from the server to the supported platforms

Install the media tools using your platform’s package manager, pip, or the official binaries:

```bash
# Example: Debian/Ubuntu
sudo apt-get update
sudo apt-get install -y ffmpeg python3-pip
python3 -m pip install --upgrade yt-dlp

# Verify
yt-dlp --version
ffmpeg -version
```

Keep yt-dlp current. Platforms change frequently, and an outdated extractor is the most common cause of “could not process this media” errors.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Create local configuration
cp .env.example .env

# 3. Start the API and Vite dev server together
npm run dev
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:3001>
- Health check: <http://localhost:3001/api/health>

The Vite dev server proxies `/api` to port `3001`, so no CORS configuration is needed for local development.

### Production

```bash
npm ci
npm run build
npm start
```

`npm start` runs with `NODE_ENV=production`, serves the built SPA from `dist/`, and listens on `PORT` (default `3001`). The production fallback route is only installed when `dist/index.html` exists, so always build before starting.

## Configuration

All backend settings are optional; defaults are suitable for local use. Copy `.env.example` to `.env` and adjust.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Set to `production` for `npm start`. |
| `PORT` | `3001` | API and production web port. |
| `TRUST_PROXY` | `loopback` | Express `trust proxy` value. Set to `1` behind one reverse proxy. |
| `CORS_ORIGINS` | localhost Vite origins | Extra comma-separated browser origins. Same-origin requests always work. |
| `YTDLP_PATH` | `yt-dlp` | Path to the yt-dlp executable. |
| `FFMPEG_PATH` | `ffmpeg` | Path to the FFmpeg executable. |
| `MAX_DOWNLOAD_MB` | `250` | Maximum size of a single downloaded file. |
| `MAX_ARCHIVE_MB` | `500` | Maximum total size of a carousel ZIP. |
| `MAX_CONCURRENT_DOWNLOADS` | `2` | Downloads processed at once. |
| `MAX_QUEUED_JOBS` | `30` | Maximum jobs waiting in the queue. |
| `MAX_ACTIVE_JOBS_PER_IP` | `4` | Per-IP concurrent queued/processing jobs. |
| `ANALYZE_TIMEOUT_MS` | `60000` | Metadata extraction timeout. |
| `DOWNLOAD_TIMEOUT_MS` | `600000` | Download timeout. |
| `ANALYSIS_TTL_MS` | `600000` | How long an analysis can start a download. |
| `JOB_TTL_MS` | `900000` | How long a ready file remains available. |
| `THUMBNAIL_TIMEOUT_MS` | `15000` | Thumbnail proxy timeout. |
| `THUMBNAIL_MAX_BYTES` | `8388608` | Maximum proxied thumbnail size. |
| `TEMP_DIR` | `<project>/.tmp/mediadown` | Temporary download directory. |
| `VITE_API_BASE_URL` | empty | API origin for a separately hosted frontend. Prefer same-origin. |
| `VITE_SITE_URL` | `https://mediadown.app` | Public origin for canonical, Open Graph, and Twitter metadata. |
| `VITE_CONTACT_EMAIL` | `support@mediadown.app` | Displayed on contact, privacy, and terms pages. |

Frontend variables are compiled at build time; rebuild after changing them.

A custom `TEMP_DIR` must be dedicated to MediaDown. On startup the server clears its contents to remove stale downloads, but it refuses to do so if a non-empty custom directory has no MediaDown marker file, protecting against a misconfigured path.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API with watch mode and the Vite dev server. |
| `npm run dev:server` | API only, with Node watch mode. |
| `npm run dev:client` | Vite frontend only. |
| `npm run build` | Build the production SPA into `dist/`. |
| `npm start` | Start the production server (serves `dist/` if present). |
| `npm test` | Offline test suite (unit + HTTP API + mocked job pipeline). |
| `npm run test:integrations` | Live platform checks against a running server. |
| `npm run check` | `npm test` followed by `npm run build`. |

## API reference

All responses are JSON except file, thumbnail, and health-adjacent streaming responses. Successful API responses include `"success": true`. Errors have this shape:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_URL",
    "message": "That link is not a supported public media URL."
  },
  "requestId": "…"
}
```

`requestId` is also returned in the `X-Request-Id` response header. Include it when reporting a problem. In production, unexpected server errors are redacted.

### `GET /api/health`

```json
{
  "success": true,
  "status": "ok",
  "service": "mediadown",
  "uptimeSeconds": 42,
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

### `GET /api/platforms`

Returns the seven adapters, their capabilities, examples, and active limits.

```json
{
  "success": true,
  "platforms": [
    {
      "id": "youtube",
      "name": "YouTube",
      "description": "Public videos and Shorts…",
      "capabilities": { "video": true, "images": false, "carousel": false, "audio": false },
      "note": "Video download includes picture and sound…",
      "exampleUrl": "https://www.youtube.com/watch?v=…",
      "accent": "#ff0033"
    }
  ],
  "limits": {
    "maxDownloadMb": 250,
    "maxArchiveMb": 500,
    "maxCarouselItems": 20
  }
}
```

### `POST /api/download/analyze`

```bash
curl -sS http://localhost:3001/api/download/analyze \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}'
```

Request body:

```json
{ "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
```

Response highlights:

```json
{
  "success": true,
  "analysisId": "uuid",
  "platform": "youtube",
  "platformName": "YouTube",
  "title": "Video title",
  "author": "Creator",
  "description": null,
  "thumbnail": "/api/download/thumbnail/<analysisId>/cover",
  "mediaType": "video",
  "duration": "3:33",
  "durationSeconds": 213,
  "formats": [
    {
      "id": "fmt:232",
      "quality": "720p HD",
      "label": "720p HD",
      "format": "mp4",
      "kind": "video",
      "height": 720,
      "width": 1280,
      "fps": 30,
      "fileSize": null,
      "fileSizeLabel": null,
      "audio": "merged",
      "downloadAvailable": true
    }
  ],
  "items": [],
  "itemCount": 0,
  "note": null,
  "platformNote": "Video download includes picture and sound…",
  "expiresAt": "2026-01-01T00:10:00.000Z"
}
```

For images and carousels, `mediaType` is `"image"` or `"carousel"`; `items` contains IDs like `item:0`, dimensions, media kind, and per-item thumbnails. `formats` is empty for image-only media.

The analysis is cached in memory until `expiresAt`. Analyze again after expiry.

### `POST /api/download/start`

Start a video download:

```json
{
  "analysisId": "uuid",
  "formatId": "fmt:232"
}
```

Start one carousel/image item:

```json
{
  "analysisId": "uuid",
  "itemId": "item:0"
}
```

Download every item as a ZIP:

```json
{
  "analysisId": "uuid",
  "archiveAll": true
}
```

You may send `url` instead of `analysisId`; MediaDown will analyze it first. `quality` can be used instead of `formatId` when it matches a format label or height.

The response is `202 Accepted` with a job:

```json
{
  "success": true,
  "jobId": "uuid",
  "status": "queued",
  "progress": 0,
  "stage": "queued",
  "platform": "youtube",
  "platformName": "YouTube",
  "title": "Video title",
  "mediaType": "video",
  "createdAt": "2026-01-01T00:00:00.000Z",
  "expiresAt": "2026-01-01T00:25:00.000Z"
}
```

### `GET /api/download/jobs/:jobId`

Poll for progress. Statuses: `queued`, `processing`, `ready`, `failed`.

```json
{
  "success": true,
  "jobId": "uuid",
  "status": "processing",
  "progress": 62,
  "stage": "downloading",
  "mediaType": "video",
  "title": "Video title"
}
```

When ready, the job includes `fileName`, `contentType`, `fileSize`, `fileSizeLabel`, and a signed `downloadUrl`:

```json
{
  "status": "ready",
  "progress": 100,
  "stage": "ready",
  "fileName": "Video title.mp4",
  "contentType": "video/mp4",
  "fileSize": 29989273,
  "fileSizeLabel": "28.6 MB",
  "downloadUrl": "/api/download/file/<jobId>?token=<signed-token>"
}
```

When failed, it includes `error: { code, message }`. A ready file is only available until the job expires.

### `GET /api/download/file/:jobId?token=…`

Streams the prepared file with `Content-Disposition: attachment`. Supports HTTP range requests. Invalid or expired tokens return `403`/`410`; a missing token returns `400`.

### `GET /api/download/thumbnail/:analysisId/:key`

Proxies the platform thumbnail through the server. `key` is `cover` or `item-<n>`. Thumbnails are size-limited, content-type checked, DNS/SSRF checked, and fall back to a local SVG placeholder. Thumbnails expire with their analysis.

### Common error codes

| Code | Meaning |
| --- | --- |
| `INVALID_REQUEST` | Malformed JSON or failed request validation. |
| `INVALID_URL` | Not a valid, supported media URL for that platform. |
| `UNSUPPORTED_PLATFORM` | Host is not one of the seven supported platforms. |
| `PRIVATE_CONTENT` | Login, private account, or access-controlled content. |
| `AGE_RESTRICTED`, `MEMBERS_ONLY`, `GEO_RESTRICTED` | Platform access restriction. |
| `MEDIA_UNAVAILABLE` | Deleted, removed, or no longer public. |
| `PLATFORM_RATE_LIMITED` | Upstream rate limit. Retry later. |
| `PROVIDER_TIMEOUT` | Metadata or media request timed out. |
| `NO_MEDIA`, `FORMAT_UNAVAILABLE` | No usable public format is exposed. |
| `FILE_TOO_LARGE`, `ARCHIVE_TOO_LARGE` | Configured size limit exceeded. |
| `ANALYSIS_EXPIRED` | Analyze again; the analysis TTL elapsed. |
| `JOB_NOT_FOUND`, `JOB_NOT_READY`, `INVALID_DOWNLOAD_TOKEN`, `DOWNLOAD_EXPIRED` | Job/token lifecycle errors. |
| `TOO_MANY_JOBS`, `QUEUE_FULL`, `RATE_LIMITED` | Slow down; queue or per-IP limits reached. |

## Project structure

```
.
├── index.html                 # SPA shell, SEO metadata, JSON-LD
├── public/                    # favicon, OG image, robots, manifest, sitemap
├── src/
│   ├── components/            # Navbar, Downloader, cards, history, FAQ, footer…
│   ├── pages/                 # Home, About, Contact, Privacy, Terms, 404
│   ├── lib/                   # API client, platform metadata, helpers
│   ├── hooks/                 # Recent history persistence
│   └── styles.css             # Design system, responsive and dark-mode styles
├── server/
│   ├── app.js                 # Express app, security middleware, static serving
│   ├── server.js              # Startup and graceful shutdown
│   ├── config/                # Environment configuration
│   ├── middleware/            # Validation, rate limits, request IDs, errors
│   ├── routes/                # /api/download routes
│   ├── controllers/           # HTTP handlers
│   ├── services/
│   │   ├── *Service.js        # Seven platform adapters
│   │   ├── adapterFactory.js  # Shared validation + metadata normalization
│   │   ├── ytdlpEngine.js     # yt-dlp execution and error mapping
│   │   ├── analysisStore.js   # TTL analysis cache
│   │   ├── jobManager.js      # Queue, progress, ZIP, signed file tokens
│   │   ├── thumbnailService.js# Safe thumbnail proxy + SVG fallback
│   │   └── downloadService.js # Analyze/start orchestration
│   ├── utils/                 # URL/SSRF, formatting, errors, logging
│   └── tests/                 # Offline unit, API, and job pipeline tests
├── scripts/test-integrations.js
├── vite.config.js
└── .env.example
```

## Security notes

- **URL validation:** only `http`/`https`, no embedded credentials, no unusual ports, maximum 2048 characters, no control characters, fragments stripped, and HTTPS enforced.
- **Platform allowlists:** each adapter accepts an explicit host list and path pattern. Profile, feed, search, and other non-media pages are rejected before any engine call.
- **SSRF protection for thumbnails:** remote image URLs must be HTTP(S), use standard ports, and resolve only to public IPs. Redirects are re-checked, limited to two, and image types/sizes are capped.
- **Request limits:** JSON bodies are capped at 16 KB; `analysisId` values are UUIDs; item indexes and selection payloads are validated with Zod.
- **Rate limits:** general, analyze, start, file, and thumbnail buckets, keyed by client IP. `TRUST_PROXY` must match your proxy topology so limits use the correct client address.
- **Browser hardening:** Helmet with a strict CSP (no third-party scripts/styles/fonts), `X-Content-Type-Options`, frame denial, referrer policy, and same-origin CORS by default.
- **File safety:** server-generated file names, sanitized download names, size caps, per-job random tokens, no directory traversal in job paths, and temp cleanup on startup/expiry.
- **Secrets:** keep `.env` out of version control. The repository ignores `.env` while retaining `.env.example`.
- **No credential handling:** MediaDown does not accept cookies, tokens, or platform passwords, and does not attempt authentication bypass.

## Deployment

A single Node process can serve the API and the built SPA. A typical setup:

```bash
git clone <your-repo> mediadown
cd mediadown
npm ci --omit=dev
npm run build
cp .env.example .env
# edit .env, then:
NODE_ENV=production npm start
```

`npm ci --omit=dev` skips Vite, so run `npm ci` (including dev dependencies) on the build machine or build in CI before deploying. If you build on a different machine, copy `dist/` with the application.

Behind Nginx:

```nginx
server {
  listen 443 ssl http2;
  server_name mediadown.example.com;

  client_max_body_size 1m;

  location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;          # stream large downloads
    proxy_read_timeout 900s;
  }
}
```

Set `TRUST_PROXY=1` (or the correct hop count) in `.env` when behind that proxy. Serve over HTTPS so download tokens are not exposed in transit.

Before deploying to your own domain, set `VITE_SITE_URL` and update the origin in `public/robots.txt` and `public/sitemap.xml`, then rebuild. These values control canonical URLs, Open Graph previews, and crawler discovery.

Operational recommendations:

- Keep yt-dlp updated (for example with a scheduled task) and monitor `/api/health`.
- Mount `TEMP_DIR` on a disk with enough free space for the configured limits.
- Run one instance per temp directory. Jobs and analyses are in memory; for multiple instances, add a shared job queue (Redis/BullMQ) and shared object storage, or use sticky sessions.
- Set a reverse-proxy upload/body limit and a request timeout above `DOWNLOAD_TIMEOUT_MS`.
- Use process supervision (systemd, Docker, PM2) and graceful shutdown so temp files are cleaned.

## Testing

Offline suite (no platform network access required):

```bash
npm test
```

It covers URL/SSRF rules, formatting helpers, adapter registry and URL validation, metadata normalization, HTTP health/platforms/error behavior, CORS rejection, the job pipeline, ZIP packaging with a mocked engine, signed file tokens, and TTL errors.

Live integration checks (requires a running server and network access to the platforms):

```bash
# Server in another terminal: npm run dev
npm run test:integrations

# Restrict platforms
npm run test:integrations -- --platforms=youtube,reddit

# Allow partial failures (useful in CI with flaky platform access)
npm run test:integrations -- --best-effort

# Also verify a real video download and range streaming (opt-in)
npm run test:integrations -- --download
```

Live results depend on platform behavior, server region, rate limits, and whether the sample post is still public. A platform check failing does not necessarily indicate a code defect: private/login-gated content, bot checks, and geo restrictions are reported as errors by design.

## Limitations

- **Public content only.** Private, friends-only, follower-only, group, age-restricted, subscriber-only, and geo-blocked content is intentionally unsupported.
- **No DRM or access-control bypass.** No Netflix-style DRM, no cookie/login impersonation, no paywall circumvention.
- **No audio-only downloads.** Video downloads include audio; separate MP3/M4A extraction is not offered.
- **Platform volatility.** These sites change often. An outdated yt-dlp or a new anti-bot measure can break extraction until the engine is updated.
- **Carousel support varies.** Instagram and other carousel URLs may require sign-in or may expose only some items. The API reports what is actually available.
- **Watermarks stay.** TikTok watermarks and platform attribution are preserved.
- **In-memory state.** Analyses, job status, and signed tokens are process-local and disappear on restart or after TTL. There is no download resume.
- **Single-server assumption.** The default queue, rate limiting, and file storage are not shared across instances.
- **File size limits.** Defaults are 250 MB per file and 500 MB per ZIP. Larger media fails with a clear error; raise limits deliberately.
- **No guarantee of availability.** MediaDown depends on third-party platforms and public network access. It cannot download content the platform does not serve publicly.

## Legal and responsible use

MediaDown is a technical tool, not a license to reuse content. Copyright and platform terms still apply. Use it only for media you own, media licensed for your use, or where applicable law permits the download. Do not use it to redistribute copyrighted work, circumvent access controls, harass creators, or violate privacy. Respect platform terms, robots policies, and rate limits. Preserve watermarks and attribution. The operators of a deployment are responsible for how it is used.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `ENGINE_UNAVAILABLE` | yt-dlp is missing from `PATH` | Install yt-dlp or set `YTDLP_PATH` to its absolute path. |
| `NO_MEDIA` / `FORMAT_UNAVAILABLE` | Platform exposes no public file, or extractor is stale | Update yt-dlp; verify the post is public. |
| `PRIVATE_CONTENT` | Login or access restriction | MediaDown cannot and will not bypass it. |
| `PROCESSING_FAILED` | New platform anti-bot or unsupported layout | Update yt-dlp; check server logs for the unmapped stderr. |
| `PLATFORM_RATE_LIMITED` | Too many upstream requests | Wait, lower concurrency, or retry later. |
| Downloads work but previews do not | Upstream thumbnail blocked or private | A local SVG placeholder is used; the download can still work. |
| Frontend 404 in production | `dist/` was not built | Run `npm run build`, then restart. |
| CORS error from another origin | Origin not in `CORS_ORIGINS` | Add the exact origin and restart, or serve the frontend same-origin. |
| 429 immediately behind a proxy | `TRUST_PROXY` misconfigured | Set the correct proxy hop count so the real client IP is used. |

Enable debug visibility by watching server logs. Errors returned to clients include a `requestId`, and the same ID appears in `X-Request-Id` for correlation.

---

MediaDown is intended for lawful, authorized downloads of public media. Build responsibly.
# MediaDown
