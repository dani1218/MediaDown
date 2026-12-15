import {
  DownloadCloud,
  Gauge,
  Images,
  MonitorSmartphone,
  ShieldCheck,
  SlidersHorizontal,
  UserX,
  Zap,
} from 'lucide-react';

const FEATURES = [
  {
    icon: DownloadCloud,
    title: 'One universal input',
    copy: 'Paste a link from any supported platform. MediaDown identifies the source and routes it through a dedicated adapter.',
    className: 'feature-wide',
  },
  {
    icon: Zap,
    title: 'Fast, streamed preparation',
    copy: 'A bounded job queue prepares files efficiently without loading entire videos into browser memory.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Real quality choices',
    copy: 'See the formats each platform actually exposes, from 360p up to 4K when available, with file sizes where known.',
  },
  {
    icon: Images,
    title: 'Images & carousels',
    copy: 'Preview every public image in a post, download one item, or package the whole carousel into a ZIP.',
    className: 'feature-wide',
  },
  {
    icon: MonitorSmartphone,
    title: 'Built for every screen',
    copy: 'A responsive, keyboard-friendly interface with light and dark themes that remembers your preference.',
  },
  {
    icon: UserX,
    title: 'No registration',
    copy: 'No account, email, or app install. Recent links stay in your browser, and you can clear them anytime.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe by default',
    copy: 'Strict URL allowlists, SSRF protection, rate limits, download size caps, and automatic temp-file cleanup.',
    className: 'feature-wide',
  },
  {
    icon: Gauge,
    title: 'Honest states',
    copy: 'Clear progress, real failures, and platform limitations — never a simulated success or a fake download button.',
  },
];

export function Features() {
  return (
    <section className="section features-section" id="features" aria-labelledby="features-title">
      <div className="container">
        <div className="section-heading centered">
          <span className="eyebrow">The details matter</span>
          <h2 id="features-title">Everything you need, nothing you don’t</h2>
          <p>
            A focused downloader with the security and UX hygiene you would expect from a modern SaaS product.
          </p>
        </div>

        <div className="feature-grid">
          {FEATURES.map(({ icon: Icon, title, copy, className = '' }) => (
            <article className={`feature-card ${className}`} key={title}>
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
  );
}
