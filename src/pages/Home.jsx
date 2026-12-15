import { useCallback, useState } from 'react';
import { Layers3, ShieldCheck, Sparkles, UserX } from 'lucide-react';
import { Downloader } from '../components/Downloader';
import { PlatformsSection } from '../components/sections/PlatformsSection';
import { HowItWorks } from '../components/sections/HowItWorks';
import { Features } from '../components/sections/Features';
import { FAQ } from '../components/sections/FAQ';
import { CTA } from '../components/sections/CTA';
import { RecentHistory } from '../components/sections/RecentHistory';
import { PlatformIcon } from '../components/PlatformIcon';
import { PLATFORM_LIST } from '../lib/platforms';
import { useRecentHistory } from '../lib/useRecentHistory';
import { usePageMeta } from '../lib/usePageMeta';

const ORBIT_ITEMS = [
  { id: 'youtube', className: 'orbit-youtube' },
  { id: 'instagram', className: 'orbit-instagram' },
  { id: 'tiktok', className: 'orbit-tiktok' },
  { id: 'x', className: 'orbit-x' },
  { id: 'reddit', className: 'orbit-reddit' },
  { id: 'pinterest', className: 'orbit-pinterest' },
];

export function Home() {
  const [prefill, setPrefill] = useState(null);
  const { items, addItem, clear, remove } = useRecentHistory();

  usePageMeta({
    title: 'Download public social media content',
    description:
      'Paste a public link and download supported videos or images from YouTube, Facebook, Instagram, TikTok, X, Pinterest, and Reddit. Preview formats and choose quality.',
  });

  const scrollToDownloader = useCallback(() => {
    window.setTimeout(() => {
      document.getElementById('downloader')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, []);

  const handleSelectPlatform = useCallback(
    (platform) => {
      setPrefill({ url: platform.example, key: Date.now() });
      scrollToDownloader();
    },
    [scrollToDownloader],
  );

  const handleSelectRecent = useCallback(
    (item) => {
      setPrefill({ url: item.url, key: Date.now() });
      scrollToDownloader();
    },
    [scrollToDownloader],
  );

  const handlePrefillHandled = useCallback(() => setPrefill(null), []);

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-grid" aria-hidden="true" />
        <span className="hero-blob hero-blob-one" aria-hidden="true" />
        <span className="hero-blob hero-blob-two" aria-hidden="true" />
        <div className="hero-orbit" aria-hidden="true">
          {ORBIT_ITEMS.map((item) => (
            <span className={`orbit-chip ${item.className}`} key={item.id}>
              <PlatformIcon platform={item.id} size={19} />
            </span>
          ))}
        </div>

        <div className="container hero-content">
          <div className="hero-badge">
            <span className="badge-pulse" />
            Public media, thoughtfully handled
            <span className="badge-separator" />
            <ShieldCheck size={13} />
            No sign-up
          </div>

          <h1 id="hero-title" className="hero-title">
            Download your favorite
            <span className="gradient-text">social media content</span>
          </h1>
          <p className="hero-subtitle">
            One simple tool to download supported videos and images from your favorite social platforms. Preview first,
            choose the quality, and keep watermarks intact.
          </p>

          <Downloader
            prefill={prefill}
            onPrefillHandled={handlePrefillHandled}
            onAnalyzed={addItem}
          />

          <div className="hero-trust" aria-label="MediaDown highlights">
            <span>
              <Layers3 size={15} />
              7 supported platforms
            </span>
            <span>
              <Sparkles size={15} />
              Up to 4K where available
            </span>
            <span>
              <UserX size={15} />
              No account required
            </span>
            <span>
              <ShieldCheck size={15} />
              Public content only
            </span>
          </div>

          <div className="hero-platform-line" aria-label="Supported platforms">
            <span className="line-label">Works with</span>
            {PLATFORM_LIST.map((platform) => (
              <span key={platform.id} className="hero-platform-pill">
                <PlatformIcon platform={platform.id} size={16} />
                <span>{platform.shortName}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <RecentHistory items={items} onSelect={handleSelectRecent} onClear={clear} onRemove={remove} />

      <PlatformsSection onSelectPlatform={handleSelectPlatform} />
      <HowItWorks />
      <Features />
      <FAQ />
      <CTA />
    </>
  );
}
