export class AppError extends Error {
  constructor(status, code, message, options = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.retryAfter = options.retryAfter;
    this.expose = options.expose ?? status < 500;
    this.details = options.details;
  }
}

export const badRequest = (message, code = 'INVALID_REQUEST', details) =>
  new AppError(400, code, message, { details });

export const unsupportedPlatform = (message = 'That link is not from a supported platform.') =>
  new AppError(422, 'UNSUPPORTED_PLATFORM', message);

export const invalidUrl = (message = 'Enter a valid public social media URL.') =>
  new AppError(400, 'INVALID_URL', message);

export const notFound = (message = 'The requested resource was not found.') =>
  new AppError(404, 'NOT_FOUND', message);

export const tooManyRequests = (message = 'Too many requests. Please wait a moment and try again.') =>
  new AppError(429, 'RATE_LIMITED', message);
