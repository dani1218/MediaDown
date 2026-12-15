import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { PLATFORM_LIST } from '../../lib/platforms';
import { PlatformIcon } from '../PlatformIcon';

export function PlatformsSection({ onSelectPlatform }) {
  return (
    <section className="section platforms-section" id="platforms" aria-labelledby="platforms-title">
      <div className="container">
        <div className="section-heading centered">
          <span className="eyebrow">Seven platforms, one workflow</span>
          <h2 id="platforms-title">Supported platforms</h2>
          <p>
            MediaDown adapts to each platform’s public capabilities. Pick a card to load an example link, or paste your own.
          </p>
        </div>

        <div className="platform-grid">
          {PLATFORM_LIST.map((platform, index) => (
            <button
              type="button"
              key={platform.id}
              className={`platform-card platform-card-${platform.id}`}
              style={{ '--platform-accent': platform.accent, '--stagger': `${index * 55}ms` }}
              onClick={() => onSelectPlatform(platform)}
            >
              <span className="platform-card-glow" aria-hidden="true" />
              <span className="platform-card-top">
                <span className="platform-icon-box">
                  <PlatformIcon platform={platform.id} size={24} />
                </span>
                <ArrowUpRight size={17} className="platform-arrow" />
              </span>
              <span className="platform-card-name">
                {platform.name}
                <small>{platform.tagline}</small>
              </span>
              <span className="platform-card-description">{platform.description}</span>
              <span className="platform-feature-row">
                {platform.features.map((feature) => (
                  <span key={feature} className="feature-chip">
                    {feature}
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>

        <div className="section-note">
          <ShieldCheck size={17} />
          <span>
            Public content only. MediaDown respects platform access controls and never signs in to private accounts.
          </span>
        </div>
      </div>
    </section>
  );
}
