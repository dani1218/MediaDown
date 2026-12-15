import { config } from '../config/index.js';
import { detectPlatform, getPlatformById, getPlatforms } from './platformRegistry.js';
import { analysisStore } from './analysisStore.js';
import { jobManager } from './jobManager.js';
import { normalizeInputUrl } from '../utils/url.js';
import { AppError } from '../utils/errors.js';

function findFormat(analysis, { formatId, quality }) {
  if (formatId) {
    const format = analysis.formats.find((candidate) => candidate.id === formatId);
    if (!format) {
      throw new AppError(400, 'FORMAT_UNAVAILABLE', 'That quality is not available. Analyze the link again.');
    }
    return format;
  }

  if (quality) {
    const normalized = String(quality).trim().toLowerCase();
    const direct = analysis.formats.find(
      (candidate) =>
        candidate.quality.toLowerCase() === normalized ||
        candidate.label.toLowerCase() === normalized ||
        String(candidate.height || '') === normalized.replace(/p$/, ''),
    );
    if (direct) return direct;
    throw new AppError(400, 'FORMAT_UNAVAILABLE', 'That quality is not available for this media.');
  }

  return analysis.formats[0] || null;
}

class DownloadService {
  async analyze(rawUrl) {
    const parsedUrl = normalizeInputUrl(rawUrl);
    const service = detectPlatform(parsedUrl);
    const cached = analysisStore.findByInputUrl(parsedUrl.href);
    if (cached) return cached;
    const analysis = await service.analyze(parsedUrl);
    return analysisStore.create({
      inputUrl: parsedUrl.href,
      sourceUrl: analysis.resolvedUrl || parsedUrl.href,
      service,
      analysis,
    });
  }

  platforms() {
    return {
      success: true,
      platforms: getPlatforms(),
      limits: {
        maxDownloadMb: config.maxDownloadMb,
        maxArchiveMb: config.maxArchiveMb,
        maxCarouselItems: config.maxPlaylistItems,
      },
    };
  }

  async start(payload, ip) {
    let record;
    let analysis;

    if (payload.analysisId) {
      record = analysisStore.get(payload.analysisId);
      analysis = record.publicAnalysis;
    } else if (payload.url) {
      analysis = await this.analyze(payload.url);
      record = analysisStore.get(analysis.analysisId);
    } else {
      throw new AppError(400, 'INVALID_REQUEST', 'Provide an analyzed link or analysisId to start a download.');
    }

    if (payload.archiveAll) {
      return jobManager.createJob({ record, archiveAll: true, ip });
    }

    if (payload.itemId || Number.isInteger(payload.itemIndex)) {
      let index = payload.itemIndex;
      if (payload.itemId) {
        const item = analysis.items.find((candidate) => candidate.id === payload.itemId);
        if (!item) {
          throw new AppError(400, 'INVALID_SELECTION', 'That item is not part of this post.');
        }
        index = item.index;
      }
      return jobManager.createJob({ record, itemIndex: index, ip });
    }

    if (analysis.mediaType === 'video') {
      const format = findFormat(analysis, payload);
      if (!format) {
        throw new AppError(400, 'FORMAT_UNAVAILABLE', 'No downloadable video formats are available.');
      }
      return jobManager.createJob({ record, format, ip });
    }

    if (analysis.items.length === 1) {
      return jobManager.createJob({ record, itemIndex: 0, ip });
    }

    throw new AppError(400, 'INVALID_SELECTION', 'Choose an item to download or download the complete post.');
  }

  job(id) {
    return jobManager.getPublicJob(id);
  }

  file(id, token) {
    return jobManager.getFile(id, token);
  }
}

export const downloadService = new DownloadService();
export { findFormat, getPlatformById };
