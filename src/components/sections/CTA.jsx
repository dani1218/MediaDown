import { ArrowDownToLine, ShieldCheck } from 'lucide-react';

export function CTA() {
  return (
    <section className="section cta-section" aria-labelledby="cta-title">
      <div className="container">
        <div className="cta-panel">
          <span className="cta-ring cta-ring-one" aria-hidden="true" />
          <span className="cta-ring cta-ring-two" aria-hidden="true" />
          <span className="eyebrow light">Ready when you are</span>
          <h2 id="cta-title">Save that public post, cleanly.</h2>
          <p>Paste the link. Preview what’s available. Download only what you have the right to use.</p>
          <div className="cta-actions">
            <a className="button button-white button-large" href="#downloader">
              <ArrowDownToLine size={18} />
              Start a download
            </a>
            <span>
              <ShieldCheck size={16} />
              No sign-up · No watermarks removed
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
