import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'The requested endpoint does not exist.'));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    if (typeof next === 'function') next(error);
    return;
  }

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong on our side. Please try again.';
  let details;

  if (error instanceof ZodError) {
    status = 400;
    code = 'INVALID_REQUEST';
    message = error.issues[0]?.message || 'The request is invalid.';
    details = error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
  } else if (error instanceof AppError) {
    status = error.status;
    code = error.code;
    message = error.expose ? error.message : 'Something went wrong. Please try again.';
    details = error.details;
  } else if (error?.type === 'entity.too.large') {
    status = 413;
    code = 'REQUEST_TOO_LARGE';
    message = 'The request is too large.';
  } else if (error?.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'The request body must be valid JSON.';
  } else {
    logger.error('Unhandled request error', {
      requestId: req.id,
      message: error?.message,
      stack: config.isProduction ? undefined : error?.stack,
    });
  }

  if (status >= 500) {
    logger.error('Request failed', { requestId: req.id, code, message });
  }

  res.status(status).json({
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    requestId: req.id,
  });
}
