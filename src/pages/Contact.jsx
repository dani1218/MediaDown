import { Link } from 'react-router-dom';
import { ArrowRight, Copyright, LifeBuoy, Mail, ShieldCheck } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'support@mediadown.app';

export function Contact() {
  usePageMeta({
    title: 'Contact',
    description: 'Contact the MediaDown team about support, privacy, or copyright concerns.',
  });

  return (
    <div className="page-shell">
      <section className="page-hero">
        <div className="container narrow">
          <span className="eyebrow">
            <Mail size={14} />
            Contact
          </span>
          <h1>Let’s get to the right answer.</h1>
          <p>
            Questions about a failed link, privacy, or how the service handles media? Email is the most reliable way to
            reach the operator of this MediaDown deployment.
          </p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container contact-grid">
          <div className="contact-primary card">
            <span className="contact-icon">
              <LifeBuoy size={24} />
            </span>
            <h2>Support &amp; general questions</h2>
            <p>Include the public URL, the platform, and the error message if one appeared. Do not send passwords or cookies.</p>
            <a className="button button-primary" href={`mailto:${CONTACT_EMAIL}?subject=MediaDown%20support`}>
              <Mail size={17} />
              {CONTACT_EMAIL}
            </a>
            <small>Response times depend on the operator of this deployment.</small>
          </div>

          <div className="contact-side">
            <div className="contact-card card">
              <span className="feature-icon">
                <Copyright size={19} />
              </span>
              <div>
                <h3>Copyright concerns</h3>
                <p>
                  MediaDown does not host user media. If you believe a link is being used improperly, contact the
                  platform and the deployment operator with the relevant details.
                </p>
                <a href={`mailto:${CONTACT_EMAIL}?subject=MediaDown%20copyright%20concern`}>
                  Contact about copyright <ArrowRight size={14} />
                </a>
              </div>
            </div>

            <div className="contact-card card">
              <span className="feature-icon">
                <ShieldCheck size={19} />
              </span>
              <div>
                <h3>Privacy questions</h3>
                <p>
                  Ask about processed links, temporary files, or local browser history. We do not maintain user accounts
                  or media archives.
                </p>
                <Link to="/privacy">
                  Read the privacy policy <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="container contact-tips card">
          <h2>Before you write</h2>
          <div className="contact-tip-grid">
            <div>
              <strong>Confirm the post is public</strong>
              <span>Open the link in a private browser window. If it asks you to sign in, MediaDown cannot access it.</span>
            </div>
            <div>
              <strong>Try once more, later</strong>
              <span>Platforms rate-limit and change endpoints frequently. A temporary failure is often not permanent.</span>
            </div>
            <div>
              <strong>Check the FAQ</strong>
              <span>Most questions about supported formats, privacy, and limitations are answered there.</span>
            </div>
          </div>
          <Link to="/#faq" className="text-link">
            Visit the FAQ <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
