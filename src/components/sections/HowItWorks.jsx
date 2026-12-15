import { ClipboardPaste, Copy, Download, ScanSearch, SlidersHorizontal } from 'lucide-react';

const STEPS = [
  {
    icon: Copy,
    title: 'Copy a public link',
    copy: 'Open a public post, Reel, Short, video, or Pin and copy its direct URL.',
  },
  {
    icon: ClipboardPaste,
    title: 'Paste it into MediaDown',
    copy: 'The platform is detected automatically. No account or extension is needed.',
  },
  {
    icon: ScanSearch,
    title: 'Preview the media',
    copy: 'We read the public metadata and show the title, thumbnail, duration, and available items.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Choose your format',
    copy: 'Select an available video quality, a single image, or the full carousel.',
  },
  {
    icon: Download,
    title: 'Download securely',
    copy: 'Your file is prepared and streamed through MediaDown, then temporary files are removed.',
  },
];

export function HowItWorks() {
  return (
    <section className="section how-section" id="how-it-works" aria-labelledby="how-title">
      <div className="container">
        <div className="section-heading">
          <span className="eyebrow">Designed to stay out of the way</span>
          <h2 id="how-title">How it works</h2>
          <p>From copied link to saved file in five clear steps. No fake buttons, no hidden redirects.</p>
        </div>

        <ol className="steps-grid">
          {STEPS.map(({ icon: Icon, title, copy }, index) => (
            <li className="step-card" key={title} style={{ '--stagger': `${index * 70}ms` }}>
              <div className="step-topline">
                <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="step-icon">
                  <Icon size={20} />
                </span>
              </div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </li>
          ))}
        </ol>

        <div className="workflow-strip">
          <div>
            <span className="strip-dot" />
            <span>URL validated</span>
          </div>
          <span className="strip-line" aria-hidden="true" />
          <div>
            <span className="strip-dot" />
            <span>Public metadata</span>
          </div>
          <span className="strip-line" aria-hidden="true" />
          <div>
            <span className="strip-dot" />
            <span>Real download</span>
          </div>
        </div>
      </div>
    </section>
  );
}
