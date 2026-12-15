import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowDownToLine, Menu, Moon, Sun, X } from 'lucide-react';
import { Logo } from './Logo';
import { useTheme } from '../lib/theme';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'How It Works', to: '/#how-it-works' },
  { label: 'Platforms', to: '/#platforms' },
  { label: 'FAQ', to: '/#faq' },
  { label: 'About', to: '/about' },
];

function scrollToHash(hash) {
  const id = hash.replace('#', '');
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (window.history?.replaceState) {
    window.history.replaceState(null, '', `/#${id}`);
  }
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleHashNavigation = (event, to) => {
    if (!to.startsWith('/#')) return;
    if (location.pathname === '/') {
      event.preventDefault();
      scrollToHash(to.slice(1));
    }
    setOpen(false);
  };

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${open ? 'menu-open' : ''}`}>
      <div className="container nav-shell">
        <Logo />

        <nav className="desktop-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className={`nav-link ${location.pathname === item.to ? 'is-active' : ''}`}
              onClick={(event) => handleHashNavigation(event, item.to)}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="icon-button theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          >
            <span className="theme-icon-wrap">
              <Sun size={18} className={isDark ? 'is-hidden-theme' : ''} />
              <Moon size={18} className={isDark ? '' : 'is-hidden-theme'} />
            </span>
          </button>
          <Link
            to="/#downloader"
            className="button button-small nav-cta"
            onClick={(event) => handleHashNavigation(event, '/#downloader')}
          >
            <ArrowDownToLine size={16} />
            Download
          </Link>
          <button
            type="button"
            className="icon-button mobile-menu-button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      <div id="mobile-navigation" className={`mobile-nav ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <nav aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="mobile-nav-link"
              tabIndex={open ? 0 : -1}
              onClick={(event) => handleHashNavigation(event, item.to)}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/#downloader"
            className="button mobile-nav-cta"
            tabIndex={open ? 0 : -1}
            onClick={(event) => handleHashNavigation(event, '/#downloader')}
          >
            <ArrowDownToLine size={17} />
            Start downloading
          </Link>
          <p className="mobile-nav-note">Public media only. Respect creators’ rights.</p>
        </nav>
      </div>
    </header>
  );
}
