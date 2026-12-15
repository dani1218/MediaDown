import { randomUUID } from 'node:crypto';
import { config } from '../config/index.js';
import { AppError } from '../utils/errors.js';

class AnalysisStore {
  constructor() {
    this.records = new Map();
    this.cleanupTimer = setInterval(() => this.prune(), 60_000);
    this.cleanupTimer.unref?.();
  }

  create({ inputUrl, sourceUrl, service, analysis }) {
    this.prune();
    const id = randomUUID();
    const now = Date.now();
    const thumbnailPath = `/api/download/thumbnail/${id}`;

    const items = analysis.items.map((item, index) => ({
      ...item,
      thumbnail: analysis.itemThumbnails[index] ? `${thumbnailPath}/item-${index}` : null,
    }));

    const publicAnalysis = {
      success: true,
      analysisId: id,
      platform: service.id,
      platformName: service.name,
      title: analysis.title,
      author: analysis.author,
      description: analysis.description,
      thumbnail: analysis.thumbnailSource ? `${thumbnailPath}/cover` : null,
      mediaType: analysis.mediaType,
      duration: analysis.duration,
      durationSeconds: analysis.durationSeconds,
      formats: analysis.formats,
      items,
      itemCount: items.length,
      note: analysis.note || null,
      platformNote: analysis.platformNote || null,
      expiresAt: new Date(now + config.analysisTtlMs).toISOString(),
    };

    this.records.set(id, {
      id,
      publicAnalysis,
      inputUrl: inputUrl || sourceUrl,
      sourceUrl,
      serviceId: service.id,
      serviceName: service.name,
      createdAt: now,
      expiresAt: now + config.analysisTtlMs,
      thumbnails: {
        cover: analysis.thumbnailSource || null,
        ...Object.fromEntries(
          analysis.itemThumbnails.map((thumbnail, index) => [`item-${index}`, thumbnail]),
        ),
      },
    });

    while (this.records.size > config.maxAnalysisEntries) {
      const oldestKey = this.records.keys().next().value;
      this.records.delete(oldestKey);
    }

    return publicAnalysis;
  }

  get(id) {
    const record = this.records.get(String(id || ''));
    if (!record) {
      throw new AppError(404, 'ANALYSIS_EXPIRED', 'This analysis has expired. Analyze the link again.');
    }
    if (record.expiresAt <= Date.now()) {
      this.records.delete(record.id);
      throw new AppError(404, 'ANALYSIS_EXPIRED', 'This analysis has expired. Analyze the link again.');
    }
    return record;
  }

  getThumbnail(id, key) {
    const record = this.get(id);
    return record.thumbnails[key] || null;
  }

  findByInputUrl(inputUrl) {
    const now = Date.now();
    for (const record of this.records.values()) {
      if (record.expiresAt > now && record.inputUrl === inputUrl) {
        return record.publicAnalysis;
      }
    }
    return null;
  }

  prune() {
    const now = Date.now();
    for (const [id, record] of this.records) {
      if (record.expiresAt <= now) this.records.delete(id);
    }
  }
}

export const analysisStore = new AnalysisStore();
