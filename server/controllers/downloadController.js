import { downloadService } from '../services/downloadService.js';
import { analysisStore } from '../services/analysisStore.js';
import { streamThumbnail, sendPlaceholder } from '../services/thumbnailService.js';
import { badRequest } from '../utils/errors.js';

export async function analyzeLink(req, res) {
  const analysis = await downloadService.analyze(req.validatedBody.url);
  res.status(200).json(analysis);
}

export async function startDownload(req, res) {
  const job = await downloadService.start(req.validatedBody, req.ip);
  res.status(202).json(job);
}

export async function getJob(req, res) {
  const job = downloadService.job(req.params.jobId);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(job);
}

export async function getFile(req, res, next) {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  if (!token) throw badRequest('A download token is required.', 'INVALID_DOWNLOAD_TOKEN');

  const job = downloadService.file(req.params.jobId, token);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', job.contentType);

  res.download(job.filePath, job.fileName, (error) => {
    if (!error) return;
    if (res.headersSent) {
      res.destroy(error);
      return;
    }
    next(error);
  });
}

export async function getThumbnail(req, res) {
  const key = String(req.params.key || '');
  if (!/^(cover|item-\d{1,2})$/.test(key)) {
    sendPlaceholder(res);
    return;
  }

  let record;
  try {
    record = analysisStore.get(req.params.analysisId);
  } catch {
    sendPlaceholder(res);
    return;
  }

  const source = record.thumbnails[key];
  if (!source) {
    sendPlaceholder(res);
    return;
  }

  await streamThumbnail(source, record.serviceId, res);
}

export async function listPlatforms(req, res) {
  res.status(200).json(downloadService.platforms());
}
