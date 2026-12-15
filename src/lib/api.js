const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { code = 'REQUEST_FAILED', status = 0, requestId, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
    this.details = details;
  }
}

async function request(path, { method = 'GET', body, signal, timeoutMs = 90_000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'AbortError')), timeoutMs);
  const onAbort = () => controller.abort(signal.reason);
  if (signal) {
    if (signal.aborted) controller.abort(signal.reason);
    else signal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok || payload?.success === false) {
      throw new ApiError(payload?.error?.message || 'The request could not be completed.', {
        code: payload?.error?.code || `HTTP_${response.status}`,
        status: response.status,
        requestId: payload?.requestId,
        details: payload?.error?.details,
      });
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      throw new ApiError('The request was cancelled or took too long.', { code: 'REQUEST_ABORTED' });
    }
    throw new ApiError('MediaDown could not reach the server. Check your connection and try again.', {
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}

export const api = {
  analyze(url, signal) {
    return request('/api/download/analyze', { method: 'POST', body: { url }, signal, timeoutMs: 90_000 });
  },
  start(payload) {
    return request('/api/download/start', {
      method: 'POST',
      body: payload,
      timeoutMs: 120_000,
    });
  },
  job(jobId) {
    return request(`/api/download/jobs/${encodeURIComponent(jobId)}`, { timeoutMs: 20_000 });
  },
  platforms() {
    return request('/api/platforms', { timeoutMs: 20_000 });
  },
};

export function absoluteDownloadUrl(path) {
  if (!path) return null;
  return path.startsWith('http') ? path : `${API_BASE}${path}`;
}

export const absoluteAssetUrl = absoluteDownloadUrl;
