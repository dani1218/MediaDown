import { Router } from 'express';
import { analyzeLink, getFile, getJob, getThumbnail, startDownload } from '../controllers/downloadController.js';
import { analyzeLimiter, fileLimiter, startLimiter, thumbnailLimiter } from '../middleware/rateLimiter.js';
import { analyzeSchema, startSchema, validate } from '../middleware/validateRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const downloadRoutes = Router();

downloadRoutes.post('/analyze', analyzeLimiter, validate(analyzeSchema), asyncHandler(analyzeLink));
downloadRoutes.post('/start', startLimiter, validate(startSchema), asyncHandler(startDownload));
downloadRoutes.get('/jobs/:jobId', asyncHandler(getJob));
downloadRoutes.get('/file/:jobId', fileLimiter, asyncHandler(getFile));
downloadRoutes.get('/thumbnail/:analysisId/:key', thumbnailLimiter, asyncHandler(getThumbnail));
