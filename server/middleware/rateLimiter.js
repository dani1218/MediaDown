import rateLimit from 'express-rate-limit';

const handler = (req, res) => {
  res.status(429).json({
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests. Please wait a moment and try again.',
    },
    requestId: req.id,
  });
};

const base = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler,
};

export const generalLimiter = rateLimit({
  ...base,
  windowMs: 60_000,
  limit: 180,
});

export const analyzeLimiter = rateLimit({
  ...base,
  windowMs: 60_000,
  limit: 12,
  skipFailedRequests: false,
});

export const startLimiter = rateLimit({
  ...base,
  windowMs: 60_000,
  limit: 20,
});

export const fileLimiter = rateLimit({
  ...base,
  windowMs: 60_000,
  limit: 60,
});

export const thumbnailLimiter = rateLimit({
  ...base,
  windowMs: 60_000,
  limit: 120,
});
