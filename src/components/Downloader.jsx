import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardPaste,
  Clock3,
  Download,
  ExternalLink,
  FileArchive,
  FileImage,
  Film,
  Image as ImageIcon,
  Link2,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { absoluteAssetUrl, absoluteDownloadUrl, api } from '../lib/api';
import { PLATFORM_LIST, detectPlatform, normalizeInputUrl, platformFor } from '../lib/platforms';
import { useToast } from '../lib/toast';
import { PlatformBadge, PlatformIcon } from './PlatformIcon';

const LOADING_MESSAGES = [
  'Detecting the platform…',
  'Reading public metadata…',
  'Collecting available formats…',
  'Preparing your preview…',
];

const STAGE_LABELS = {
  queued: 'Waiting in the download queue',
  requesting: 'Connecting to the platform',
  downloading: 'Downloading the media',
  merging: 'Finalizing the media stream',
  saving: 'Saving the file',
  packaging: 'Packaging your downloads',
  ready: 'Your download is ready',
  failed: 'Download could not be prepared',
};

const ERROR_COPY = {
  INVALID_URL: {
    title: 'That link does not look right',
    hint: 'Check the full URL, including https://, and make sure it points to a single public post.',
  },
  UNSUPPORTED_PLATFORM: {
    title: 'This platform is not supported yet',
    hint: 'MediaDown currently supports YouTube, Facebook, Instagram, TikTok, X, Pinterest, and Reddit.',
  },
  UNSUPPORTED_URL: {
    title: 'This link type is not supported',
    hint: 'Paste a direct link to a public video, post, Reel, Short, or Pin rather than a profile or playlist.',
  },
  PRIVATE_CONTENT: {
    title: 'This content is private',
    hint: 'MediaDown only works with public posts. We do not sign in, bypass privacy settings, or access protected accounts.',
  },
  AGE_RESTRICTED: {
    title: 'Age-restricted content',
    hint: 'Age-gated media requires an authenticated session, so it cannot be downloaded here.',
  },
  MEMBERS_ONLY: {
    title: 'Subscriber-only content',
    hint: 'This post is limited to members or subscribers and is not publicly downloadable.',
  },
  MEDIA_UNAVAILABLE: {
    title: 'This media is unavailable',
    hint: 'It may have been deleted, made private, or the link may be incorrect.',
  },
  GEO_RESTRICTED: {
    title: 'Not available in this region',
    hint: 'The platform is restricting this media based on the server’s location.',
  },
  PLATFORM_RATE_LIMITED: {
    title: 'The platform is limiting requests',
    hint: 'Wait a few minutes, then try again. MediaDown is not bypassing platform limits.',
  },
  RATE_LIMITED: {
    title: 'A little too fast',
    hint: 'Please wait a minute before analyzing another link.',
  },
  NO_MEDIA: {
    title: 'No downloadable media found',
    hint: 'The post may only contain text, a live stream, or a media type the platform does not expose publicly.',
  },
  NO_DOWNLOADABLE_MEDIA: {
    title: 'No downloadable file was produced',
    hint: 'Try another format or verify the post is still public and available.',
  },
  NETWORK_ERROR: {
    title: 'We could not reach the platform',
    hint: 'Check the link and your connection, then try again in a moment.',
  },
  PROVIDER_TIMEOUT: {
    title: 'The platform took too long',
    hint: 'Large or busy posts can time out. Please try once more.',
  },
  ENGINE_UNAVAILABLE: {
    title: 'Download engine unavailable',
    hint: 'The server is missing its media engine. If you self-host MediaDown, install yt-dlp and restart the server.',
  },
  FORMAT_UNAVAILABLE: {
    title: 'That quality is no longer available',
    hint: 'Analyze the link again to refresh the available formats.',
  },
  FILE_TOO_LARGE: {
    title: 'This file is too large',
    hint: 'MediaDown enforces a server-side file-size limit. Try a lower quality option if one is available.',
  },
  ANALYSIS_EXPIRED: {
    title: 'Your preview expired',
    hint: 'Media previews are temporary. Analyze the link again to continue.',
  },
  DOWNLOAD_EXPIRED: {
    title: 'This download link expired',
    hint: 'Temporary files are removed automatically. Prepare the download again.',
  },
  JOB_NOT_FOUND: {
    title: 'Download job not found',
    hint: 'The job may have expired. Start a fresh download from the preview.',
  },
  REQUEST_ABORTED: {
    title: 'Request cancelled',
    hint: 'The lookup took too long or was cancelled. Try again when you are ready.',
  },
};

function errorCopy(error) {
  return (
    ERROR_COPY[error?.code] || {
      title: 'Something interrupted the lookup',
      hint: 'The platform may be temporarily unavailable. Please try again in a moment.',
    }
  );
}

function chooseDefaultFormat(formats) {
  if (!formats?.length) return null;
  return (
    formats.find((format) => format.height === 720) ||
    formats.find((format) => format.height === 1080) ||
    formats[0]
  );
}

function MediaImage({ src, alt, platform, className = '', eager = false }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className={`media-fallback ${className}`} role="img" aria-label={alt}>
        <PlatformIcon platform={platform} size={38} />
        <span>Preview unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={absoluteAssetUrl(src)}
      alt={alt}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

function Preview({ analysis }) {
  const isCarousel = analysis.mediaType === 'carousel';
  const item = analysis.items?.[0];
  const isImage = analysis.mediaType === 'image';
  const previewPlatform = analysis.platform;

  if (isCarousel) {
    return (
      <div className="carousel-preview" aria-label={`${analysis.itemCount} media items`}>
        {analysis.items.map((mediaItem) => (
          <div className="carousel-tile" key={mediaItem.id}>
            <MediaImage
              src={mediaItem.thumbnail || analysis.thumbnail}
              alt={mediaItem.title || `${analysis.title} item`}
              platform={previewPlatform}
              eager
            />
            <span className="carousel-type">
              {mediaItem.mediaType === 'video' ? <Film size={12} /> : <ImageIcon size={12} />}
              {mediaItem.mediaType === 'video' ? 'Video' : 'Image'}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`hero-preview ${isImage ? 'is-image' : 'is-video'}`}>
      <MediaImage
        src={analysis.thumbnail || item?.thumbnail}
        alt={analysis.title}
        platform={previewPlatform}
        eager
      />
      <div className="preview-shade" aria-hidden="true" />
      <div className="preview-topline">
        <PlatformBadge platformId={analysis.platform} />
        <span className="media-type-pill">
          {isImage ? <ImageIcon size={12} /> : <Film size={12} />}
          {isImage ? 'Image' : 'Video'}
        </span>
      </div>
      {!isImage && analysis.duration ? (
        <span className="preview-duration">
          <Clock3 size={12} />
          {analysis.duration}
        </span>
      ) : null}
      {!isImage && !analysis.thumbnail ? (
        <div className="preview-playmark" aria-hidden="true">
          <Film size={24} />
        </div>
      ) : null}
    </div>
  );
}

function LoadingState({ step, platform }) {
  return (
    <div className="lookup-loading card" role="status" aria-live="polite">
      <div className="lookup-orbit">
        <span className="orbit-ring" />
        <span className="orbit-ring orbit-ring-two" />
        {platform ? <PlatformIcon platform={platform} size={28} /> : <Link2 size={26} />}
      </div>
      <div className="lookup-copy">
        <span className="eyebrow">Talking to the platform</span>
        <h3>Analyzing your public link</h3>
        <p>{LOADING_MESSAGES[step]}</p>
      </div>
      <div className="indeterminate-bar" aria-hidden="true">
        <span />
      </div>
      <div className="lookup-skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

function AnalysisError({ error, onRetry, onDismiss }) {
  if (!error) return null;
  const copy = errorCopy(error);
  return (
    <div className="analysis-error card" role="alert">
      <span className="error-icon">
        <AlertCircle size={22} />
      </span>
      <div className="error-copy">
        <span className="error-code">{error.code?.replaceAll('_', ' ') || 'Request failed'}</span>
        <h3>{copy.title}</h3>
        <p>{error.message}</p>
        <small>{copy.hint}</small>
        {error.requestId ? <span className="request-id">Request {error.requestId.slice(0, 8)}</span> : null}
      </div>
      <div className="error-actions">
        <button type="button" className="button button-secondary button-small" onClick={onDismiss}>
          Dismiss
        </button>
        <button type="button" className="button button-small" onClick={onRetry}>
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    </div>
  );
}

function JobPanel({ job, onRetry, onSave }) {
  if (!job) return null;

  if (job.status === 'queued' || job.status === 'processing') {
    return (
      <div className="job-panel is-processing" role="status" aria-live="polite">
        <div className="job-heading">
          <span className="job-spinner">
            <LoaderCircle size={19} />
          </span>
          <div>
            <strong>{STAGE_LABELS[job.stage] || 'Preparing your download'}</strong>
            <span>Keep this tab open while MediaDown prepares the file.</span>
          </div>
          <span className="job-percent">{Math.round(job.progress || 0)}%</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(job.progress || 0)}
          aria-label="Download preparation progress"
        >
          <span style={{ width: `${Math.max(3, job.progress || 0)}%` }} />
        </div>
        <p className="job-note">
          Temporary files stay on the server only long enough to stream your download. They are deleted automatically.
        </p>
      </div>
    );
  }

  if (job.status === 'ready') {
    return (
      <div className="job-panel is-ready" role="status" aria-live="polite">
        <div className="job-ready-copy">
          <span className="ready-icon">
            <CheckCircle2 size={22} />
          </span>
          <div>
            <strong>Your file is ready</strong>
            <span>
              {job.fileSizeLabel || 'File prepared'} · {job.fileName}
            </span>
          </div>
        </div>
        <a
          className="button job-save"
          href={absoluteDownloadUrl(job.downloadUrl)}
          download={job.fileName}
          onClick={onSave}
        >
          <Download size={17} />
          Save file
        </a>
      </div>
    );
  }

  if (job.status === 'failed') {
    return (
      <div className="job-panel is-failed" role="alert">
        <span className="error-icon">
          <AlertCircle size={20} />
        </span>
        <div>
          <strong>We could not prepare this file</strong>
          <span>{job.error?.message || 'The platform did not return a downloadable file.'}</span>
        </div>
        <button type="button" className="button button-secondary button-small" onClick={onRetry}>
          <RefreshCw size={15} />
          Retry
        </button>
      </div>
    );
  }

  return null;
}

export function Downloader({ prefill, onPrefillHandled, onAnalyzed }) {
  const [url, setUrl] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [phase, setPhase] = useState('idle');
  const [selectedFormatId, setSelectedFormatId] = useState(null);
  const [error, setError] = useState(null);
  const [job, setJob] = useState(null);
  const [starting, setStarting] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [activeSelection, setActiveSelection] = useState(null);
  const { toast } = useToast();

  const inputRef = useRef(null);
  const resultRef = useRef(null);
  const abortRef = useRef(null);
  const notifiedJobs = useRef(new Set());
  const platform = useMemo(() => platformFor(url), [url]);
  const selectedFormat = analysis?.formats?.find((format) => format.id === selectedFormatId) || null;
  const jobIsActive = job && ['queued', 'processing'].includes(job.status);

  useEffect(() => {
    if (!prefill?.url) return;
    setUrl(prefill.url);
    setAnalysis(null);
    setPhase('idle');
    setError(null);
    setJob(null);
    setStarting(false);
    setSelectedFormatId(null);
    setActiveSelection(null);
    onPrefillHandled?.();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [prefill, onPrefillHandled]);

  useEffect(() => {
    if (phase !== 'analyzing') {
      setLoadingStep(0);
      return undefined;
    }
    const timer = setInterval(() => {
      setLoadingStep((step) => (step + 1) % LOADING_MESSAGES.length);
    }, 1700);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!job || !['queued', 'processing'].includes(job.status)) return undefined;
    let cancelled = false;
    let timer;

    const poll = async () => {
      try {
        const next = await api.job(job.jobId);
        if (cancelled) return;
        setJob(next);

        if (next.status === 'ready') {
          setActiveSelection(null);
          if (!notifiedJobs.current.has(next.jobId)) {
            notifiedJobs.current.add(next.jobId);
            toast({
              type: 'success',
              title: 'Download ready',
              message: 'Your file is prepared. Use “Save file” to download it.',
            });
          }
        } else if (next.status === 'failed') {
          setActiveSelection(null);
          toast({
            type: 'error',
            title: 'Download failed',
            message: next.error?.message || 'The file could not be prepared.',
          });
        } else {
          timer = setTimeout(poll, 1100);
        }
      } catch (pollError) {
        if (cancelled) return;
        setActiveSelection(null);
        setJob((current) => ({
          ...current,
          status: 'failed',
          error: { code: pollError.code, message: pollError.message },
        }));
        toast({ type: 'error', title: 'Lost track of the download', message: pollError.message });
      }
    };

    timer = setTimeout(poll, 700);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job?.jobId, job?.status, toast]);

  const resetResult = () => {
    abortRef.current?.abort();
    setAnalysis(null);
    setPhase('idle');
    setError(null);
    setJob(null);
    setStarting(false);
    setSelectedFormatId(null);
    setActiveSelection(null);
  };

  const analyzeUrl = async (rawValue) => {
    const normalized = normalizeInputUrl(rawValue);
    if (!normalized) {
      setError({ code: 'INVALID_URL', message: 'Paste a public social media link to get started.' });
      inputRef.current?.focus();
      return;
    }

    let parsed;
    try {
      parsed = new URL(normalized);
    } catch {
      setError({ code: 'INVALID_URL', message: 'Enter a complete URL, for example https://youtube.com/watch?v=…' });
      inputRef.current?.focus();
      return;
    }

    if (!['http:', 'https:'].includes(parsed.protocol) || !detectPlatform(normalized)) {
      setError({
        code: 'UNSUPPORTED_PLATFORM',
        message: 'That URL is not from one of MediaDown’s supported public platforms.',
      });
      inputRef.current?.focus();
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setUrl(normalized);
    setPhase('analyzing');
    setError(null);
    setAnalysis(null);
    setJob(null);
    setStarting(false);
    setSelectedFormatId(null);
    setActiveSelection(null);
    setLoadingStep(0);

    try {
      const result = await api.analyze(normalized, controller.signal);
      setAnalysis(result);
      const defaultFormat = chooseDefaultFormat(result.formats);
      setSelectedFormatId(defaultFormat?.id || null);
      setPhase('result');
      onAnalyzed?.({ url: normalized, title: result.title, platform: result.platform });
      toast({
        type: 'success',
        title: 'Preview ready',
        message: result.mediaType === 'carousel' ? `${result.itemCount} items found.` : 'Choose a format to continue.',
      });
      if (window.innerWidth < 820) {
        requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    } catch (lookupError) {
      if (lookupError.code === 'REQUEST_ABORTED') return;
      setPhase('idle');
      setError(lookupError);
      toast({ type: 'error', title: 'Could not analyze that link', message: lookupError.message });
    }
  };

  const handleAnalyze = (event) => {
    event?.preventDefault();
    return analyzeUrl(url);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const normalized = normalizeInputUrl(text);
        if (detectPlatform(normalized)) {
          analyzeUrl(normalized);
          return;
        }
        setUrl(normalized);
        setError(null);
        toast({ type: 'info', title: 'Link pasted', message: 'Press Download when you are ready.' });
      } else {
        toast({ type: 'info', title: 'Clipboard is empty', message: 'Copy a public media link first.' });
      }
    } catch {
      toast({
        type: 'error',
        title: 'Clipboard access was blocked',
        message: 'Paste the link with Ctrl+V or ⌘V instead.',
      });
    }
    inputRef.current?.focus();
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const text =
      event.dataTransfer.getData('text/uri-list') ||
      event.dataTransfer.getData('text/plain') ||
      '';
    if (!text.trim()) {
      toast({ type: 'info', title: 'No link found', message: 'Drop a text link from a supported platform.' });
      return;
    }
    const normalized = normalizeInputUrl(text);
    if (detectPlatform(normalized)) {
      analyzeUrl(normalized);
      return;
    }
    setUrl(normalized);
    setError(null);
    inputRef.current?.focus();
  };

  const runDownload = async (payload, selection) => {
    if (!analysis) return;
    setStarting(true);
    setActiveSelection(selection || { type: 'primary' });
    setJob(null);
    setError(null);
    try {
      const started = await api.start({ analysisId: analysis.analysisId, ...payload });
      setJob(started);
      toast({
        type: 'info',
        title: 'Preparation started',
        message: 'MediaDown is fetching the public file from the platform.',
      });
    } catch (startError) {
      setActiveSelection(null);
      setJob({
        status: 'failed',
        error: { code: startError.code, message: startError.message },
        fileSizeLabel: null,
        fileName: null,
      });
      toast({ type: 'error', title: 'Could not start the download', message: startError.message });
    } finally {
      setStarting(false);
    }
  };

  const handlePrimaryDownload = () => {
    if (!analysis) return;
    if (analysis.mediaType === 'carousel') {
      runDownload({ archiveAll: true }, { type: 'archive' });
      return;
    }
    if (analysis.mediaType === 'video') {
      if (!selectedFormat) {
        toast({ type: 'error', title: 'Choose a quality', message: 'Select one of the available video qualities first.' });
        return;
      }
      runDownload({ formatId: selectedFormat.id }, { type: 'video' });
      return;
    }
    if (analysis.items[0]) {
      runDownload({ itemId: analysis.items[0].id }, { type: 'item', itemId: analysis.items[0].id });
    }
  };

  const handleItemDownload = (item) => {
    if (!analysis || jobIsActive) return;
    runDownload({ itemId: item.id }, { type: 'item', itemId: item.id });
  };

  const retryDownload = () => {
    if (!job) return;
    const selection = activeSelection || { type: 'primary' };
    setJob(null);
    if (selection.type === 'archive') runDownload({ archiveAll: true }, selection);
    else if (selection.type === 'video') runDownload({ formatId: selectedFormat?.id }, selection);
    else if (selection.type === 'item') runDownload({ itemId: selection.itemId }, selection);
    else handlePrimaryDownload();
  };

  const handleFormatChange = (formatId) => {
    setSelectedFormatId(formatId);
    if (job) {
      setJob(null);
      setError(null);
      toast({ type: 'info', title: 'Quality updated', message: 'Prepare the download again to use this format.' });
    }
  };

  const primaryLabel = analysis
    ? analysis.mediaType === 'carousel'
      ? `Download all as ZIP (${analysis.itemCount})`
      : analysis.mediaType === 'image'
        ? 'Download image'
        : `Download ${selectedFormat?.format?.toUpperCase() || 'video'}`
    : 'Download';

  return (
    <div className="downloader" id="downloader">
      <form
        className={`url-card ${dragging ? 'is-dragging' : ''} ${phase === 'analyzing' ? 'is-busy' : ''}`}
        onSubmit={handleAnalyze}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        }}
        onDrop={handleDrop}
      >
        <label htmlFor="media-url" className="sr-only">
          Public social media URL
        </label>
        <div className="url-input-row">
          <div className="url-input-shell">
            <span className="url-leading" aria-hidden="true">
              {platform ? <PlatformIcon platform={platform.id} size={21} /> : <Link2 size={20} />}
            </span>
            <input
              ref={inputRef}
              id="media-url"
              name="url"
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
              placeholder={platform?.placeholder || 'Paste your video or image link here…'}
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                if (error?.code === 'INVALID_URL' || error?.code === 'UNSUPPORTED_PLATFORM') setError(null);
              }}
              onPaste={(event) => {
                const pasted = event.clipboardData?.getData('text');
                if (!pasted) return;
                const normalized = normalizeInputUrl(pasted);
                if (detectPlatform(normalized)) {
                  event.preventDefault();
                  analyzeUrl(normalized);
                }
              }}
              aria-describedby="url-help"
              aria-invalid={error?.code === 'INVALID_URL' || error?.code === 'UNSUPPORTED_PLATFORM' ? 'true' : 'false'}
              disabled={phase === 'analyzing'}
            />
            {platform ? (
              <span className="detected-chip" style={{ '--platform-accent': platform.accent }}>
                <Check size={12} />
                {platform.shortName}
              </span>
            ) : null}
            {url ? (
              <button
                type="button"
                className="input-clear"
                aria-label="Clear link"
                onClick={() => {
                  setUrl('');
                  setAnalysis(null);
                  setPhase('idle');
                  setError(null);
                  setJob(null);
                  inputRef.current?.focus();
                }}
              >
                <X size={16} />
              </button>
            ) : null}
          </div>

          <div className="url-buttons">
            <button type="button" className="button button-paste" onClick={handlePaste} disabled={phase === 'analyzing'}>
              <ClipboardPaste size={17} />
              <span>Paste</span>
            </button>
            <button type="submit" className="button button-primary button-download" disabled={phase === 'analyzing'}>
              {phase === 'analyzing' ? (
                <>
                  <LoaderCircle size={18} className="spin" />
                  Analyzing
                </>
              ) : (
                <>
                  <ArrowDownToLine size={18} />
                  Download
                </>
              )}
            </button>
          </div>
        </div>

        <div className="url-foot">
          <div className="platform-quicklist" aria-label="Supported platforms">
            {PLATFORM_LIST.map((item) => (
              <span
                key={item.id}
                className={`quick-platform ${platform?.id === item.id ? 'is-detected' : ''}`}
                title={item.name}
              >
                <PlatformIcon platform={item.id} size={15} />
                <em>{item.shortName}</em>
              </span>
            ))}
          </div>
          <span className="url-help" id="url-help">
            <ShieldCheck size={14} />
            Public links only. No sign-in or private content.
          </span>
        </div>

        {dragging ? (
          <div className="drop-overlay">
            <UploadCloud size={28} />
            <strong>Drop your public link here</strong>
            <span>MediaDown will detect the platform automatically.</span>
          </div>
        ) : null}
      </form>

      {phase === 'analyzing' ? <LoadingState step={loadingStep} platform={platform?.id} /> : null}

      {error && phase !== 'analyzing' ? (
        <AnalysisError
          error={error}
          onRetry={handleAnalyze}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {analysis && phase === 'result' ? (
        <section className="result-block" ref={resultRef} aria-label="Media preview and download options">
          <div className="result-card card">
            <div className="result-preview-pane">
              <Preview analysis={analysis} />
              <div className="preview-caption">
                <span>
                  <CheckCircle2 size={14} />
                  Public media detected
                </span>
                <span>{analysis.author ? `By ${analysis.author}` : 'Source: ' + analysis.platformName}</span>
              </div>
            </div>

            <div className="result-details">
              <div className="result-topline">
                <PlatformBadge platformId={analysis.platform} />
                <button type="button" className="text-button" onClick={resetResult}>
                  <RefreshCw size={14} />
                  New link
                </button>
              </div>

              <h2 className="result-title">{analysis.title}</h2>

              <div className="result-meta">
                {analysis.author ? <span>{analysis.author}</span> : null}
                {analysis.duration ? (
                  <span>
                    <Clock3 size={13} />
                    {analysis.duration}
                  </span>
                ) : null}
                <span>
                  {analysis.mediaType === 'carousel'
                    ? `${analysis.itemCount} items`
                    : analysis.mediaType === 'image'
                      ? 'Image post'
                      : 'Video'}
                </span>
                {analysis.mediaType === 'video' && analysis.formats.length ? (
                  <span>{analysis.formats.length} qualities</span>
                ) : null}
              </div>

              {analysis.mediaType === 'video' && analysis.formats.length ? (
                <fieldset className="quality-fieldset" disabled={jobIsActive || starting}>
                  <legend>
                    <span>Choose quality</span>
                    <small>Original platform formats</small>
                  </legend>
                  <div className="quality-grid">
                    {analysis.formats.map((format) => (
                      <label
                        key={format.id}
                        className={`quality-option ${selectedFormatId === format.id ? 'is-selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="quality"
                          value={format.id}
                          checked={selectedFormatId === format.id}
                          onChange={() => handleFormatChange(format.id)}
                        />
                        <span className="quality-visual">
                          <span className="quality-check">
                            <Check size={12} />
                          </span>
                          <span className="quality-main">
                            <strong>{format.label}</strong>
                            <span>
                              {format.format.toUpperCase()}
                              {format.audio === 'included' ? ' · Audio included' : ' · Audio merged'}
                            </span>
                          </span>
                          <span className="quality-size">
                            {format.fileSizeLabel || 'Size at download'}
                            {format.height >= 2160 ? <Sparkles size={12} /> : null}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              {analysis.mediaType === 'carousel' ? (
                <div className="carousel-downloads">
                  <div className="carousel-download-heading">
                    <span>Individual items</span>
                    <small>Best available quality per item</small>
                  </div>
                  <div className="carousel-item-list">
                    {analysis.items.map((item) => (
                      <div className="carousel-item-row" key={item.id}>
                        <span className={`carousel-item-thumb ${item.mediaType}`}>
                          <MediaImage
                            src={item.thumbnail || analysis.thumbnail}
                            alt=""
                            platform={analysis.platform}
                          />
                          {item.mediaType === 'video' ? <Film size={13} /> : <ImageIcon size={13} />}
                        </span>
                        <span className="carousel-item-name">
                          <strong>{item.title || `Item ${item.index + 1}`}</strong>
                          <small>
                            {item.mediaType === 'video' ? 'Video' : 'Image'}
                            {item.duration ? ` · ${item.duration}` : ''}
                          </small>
                        </span>
                        <button
                          type="button"
                          className="icon-button item-download"
                          aria-label={`Download item ${item.index + 1}`}
                          onClick={() => handleItemDownload(item)}
                          disabled={jobIsActive || starting}
                        >
                          {activeSelection?.type === 'item' &&
                          activeSelection.itemId === item.id &&
                          jobIsActive ? (
                            <LoaderCircle size={16} className="spin" />
                          ) : (
                            <Download size={16} />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {analysis.mediaType === 'image' ? (
                <div className="image-download-note">
                  <span className="image-note-icon">
                    <FileImage size={18} />
                  </span>
                  <div>
                    <strong>Original public image</strong>
                    <span>The highest image the platform exposes will be downloaded.</span>
                  </div>
                </div>
              ) : null}

              {analysis.mediaType === 'carousel' ? (
                <div className="zip-note">
                  <FileArchive size={17} />
                  <span>Download All packages authorized items into a single ZIP file.</span>
                </div>
              ) : null}

              <div className="download-area">
                {!job || job.status === 'failed' ? (
                  <div className="primary-action-row">
                    <button
                      type="button"
                      className="button button-primary button-large"
                      onClick={
                        job?.status === 'failed'
                          ? retryDownload
                          : handlePrimaryDownload
                      }
                      disabled={starting || jobIsActive || (analysis.mediaType === 'video' && !selectedFormat)}
                    >
                      {starting ? (
                        <LoaderCircle size={19} className="spin" />
                      ) : analysis.mediaType === 'carousel' ? (
                        <FileArchive size={19} />
                      ) : analysis.mediaType === 'image' ? (
                        <Download size={19} />
                      ) : (
                        <Download size={19} />
                      )}
                      {starting ? 'Starting…' : primaryLabel}
                    </button>
                    <span className="download-safety">
                      <ShieldCheck size={15} />
                      Streamed securely. Temporary files removed.
                    </span>
                  </div>
                ) : null}

                <JobPanel
                  job={job}
                  onRetry={retryDownload}
                  onSave={() =>
                    toast({
                      type: 'success',
                      title: 'Download started',
                      message: 'Your browser is saving the prepared file.',
                    })
                  }
                />
              </div>

              {(analysis.note || analysis.platformNote) && (
                <p className="platform-note">
                  <ShieldCheck size={15} />
                  {analysis.note || analysis.platformNote}
                </p>
              )}

              <p className="attribution-note">
                <ExternalLink size={14} />
                MediaDown never removes watermarks or attribution. Follow the original creator and platform terms.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {analysis ? (
        <div className="downloader-reset-row">
          <button type="button" className="text-button" onClick={resetResult}>
            <Trash2 size={14} />
            Clear preview
          </button>
          <span>Previews and download links are temporary.</span>
        </div>
      ) : null}
    </div>
  );
}
