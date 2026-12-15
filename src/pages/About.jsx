import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  Eye,
  HeartHandshake,
  KeyRound,
  Layers3,
  LockKeyhole,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Consent before convenience',
    copy: 'Public does not automatically mean free to reuse. We build around the principle that creators control their work.',
  },
  {
    icon: Eye,
    title: 'Honest by default',
    copy: 'Every status is real. If a platform blocks a format or requires authentication, MediaDown says so instead of faking a download.',
  },
  {
    icon: LockKeyhole,
    title: 'Minimum data, minimum footprint',
    copy: 'No accounts, no media archive, no tracking cookies. Links and temporary files are discarded automatically.',
  },
  {
    icon: HeartHandshake,
    title: 'Respect the source',
    copy: 'Watermarks and attribution stay in place. We do not strip creator identifiers or bypass platform controls.',
  },
];

export function About() {
  usePageMeta({
    title: 'About',
    description:
      'MediaDown is a focused, privacy-conscious downloader for supported public social media videos and images.',
  });

  return (
    <div className="page-shell">
      <section className="page-hero">
        <div className="container narrow">
          <span className="eyebrow">
            <Sparkles size={14} />
            About MediaDown
          </span>
          <h1>Public media, without the clutter.</h1>
          <p>
            MediaDown is a small, deliberately focused tool for saving supported public videos and images. It exists to
            make a common task clear, fast, and honest — not to scrape the web or work around platform boundaries.
          </p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container about-story-grid">
          <div className="story-card card">
            <span className="story-index">01</span>
            <h2>Why we built it</h2>
            <p>
              Social platforms are excellent at publishing media and inconsistent at giving you a clean copy. Most
              “downloaders” bury the actual download behind redirects, fake buttons, or vague promises. We wanted the
              opposite: paste a link, see exactly what is available, and save it with clear limits.
            </p>
            <p>
              MediaDown is intentionally not a bulk scraper. It analyzes one public post at a time, respects platform
              rate limits, and never asks for your credentials.
            </p>
          </div>
          <div className="story-card card accent-card">
            <span className="story-index">02</span>
            <h2>The short version</h2>
            <ul className="check-list">
              <li>Seven supported platforms, one workflow.</li>
              <li>No account, no email, no subscription.</li>
              <li>No permanently hosted media.</li>
              <li>No private content, DRM circumvention, or watermark removal.</li>
              <li>Real formats, real progress, real errors.</li>
            </ul>
            <Link to="/#downloader" className="button button-secondary button-small">
              Try the downloader
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-tight" aria-labelledby="values-title">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Principles</span>
            <h2 id="values-title">What guides the product</h2>
          </div>
          <div className="value-grid">
            {VALUES.map(({ icon: Icon, title, copy }) => (
              <article className="value-card" key={title}>
                <span className="feature-icon">
                  <Icon size={20} />
                </span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight" aria-labelledby="architecture-title">
        <div className="container architecture-card card">
          <div className="architecture-copy">
            <span className="eyebrow">
              <Server size={14} />
              Under the hood
            </span>
            <h2 id="architecture-title">A separate adapter for every platform</h2>
            <p>
              Each platform has its own service adapter for URL validation, metadata normalization, format rules, and
              download behavior. That keeps TikTok’s watermark preference and Instagram’s carousel handling independent,
              instead of pretending every platform behaves the same.
            </p>
            <p>
              The API validates every link against an allowlist, blocks private network targets, rate-limits requests,
              caps download sizes, and removes temporary files. Downloads stream from the prepared file — no media is
              permanently stored.
            </p>
          </div>
          <div className="architecture-list">
            <div>
              <Layers3 size={18} />
              <span>
                <strong>Frontend</strong>
                React, Vite, custom responsive design system
              </span>
            </div>
            <div>
              <Server size={18} />
              <span>
                <strong>Backend</strong>
                Node.js, Express, per-platform service adapters
              </span>
            </div>
            <div>
              <KeyRound size={18} />
              <span>
                <strong>Media engine</strong>
                Configurable public-media processor, yt-dlp by default
              </span>
            </div>
            <div>
              <LockKeyhole size={18} />
              <span>
                <strong>Storage</strong>
                In-memory jobs and short-lived temporary files only
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-tight" aria-labelledby="never-title">
        <div className="container narrow">
          <div className="never-card">
            <span className="never-icon">
              <Ban size={24} />
            </span>
            <div>
              <h2 id="never-title">What MediaDown will never do</h2>
              <ul className="clean-list">
                <li>Ask for your social media password or session cookies.</li>
                <li>Access private, friends-only, subscriber-only, or age-gated content.</li>
                <li>Bypass digital rights management or platform access controls.</li>
                <li>Remove watermarks, creator handles, or attribution.</li>
                <li>Keep an archive of the media you download.</li>
                <li>Present simulated downloads as real.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
