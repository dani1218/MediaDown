import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';
import { PLATFORM_LIST } from '../lib/platforms';
import { PlatformIcon } from './PlatformIcon';

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'support@mediadown.app';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>
            One considered tool for saving supported public media. No accounts, no content hosting, no watermark removal.
          </p>
          <div className="footer-platforms" aria-label="Supported platforms">
            {PLATFORM_LIST.map((platform) => (
              <span key={platform.id} title={platform.name}>
                <PlatformIcon platform={platform.id} size={15} />
              </span>
            ))}
          </div>
        </div>

        <div className="footer-column">
          <h3>Product</h3>
          <Link to="/#downloader">Downloader</Link>
          <Link to="/#platforms">Supported platforms</Link>
          <Link to="/#how-it-works">How it works</Link>
          <Link to="/#faq">FAQ</Link>
        </div>

        <div className="footer-column">
          <h3>Company</h3>
          <Link to="/about">About us</Link>
          <Link to="/contact">Contact</Link>
          <a href={`mailto:${CONTACT_EMAIL}`}>
            <Mail size={14} />
            {CONTACT_EMAIL}
          </a>
        </div>

        <div className="footer-column">
          <h3>Legal</h3>
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of service</Link>
          <Link to="/terms#copyright">
            Copyright &amp; takedowns <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>

      <div className="container footer-disclaimer">
        <ShieldCheck size={18} aria-hidden="true" />
        <p>
          MediaDown does not host media and does not bypass private accounts, paywalls, DRM, or platform access controls.
          Only download content you own or have permission to use. Watermarks and attribution are preserved.
        </p>
      </div>

      <div className="container footer-bottom">
        <span>© {year} MediaDown. All rights reserved.</span>
        <span className="footer-built">Made for the open, public web.</span>
      </div>
    </footer>
  );
}
