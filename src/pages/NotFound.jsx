import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../lib/usePageMeta';

export function NotFound() {
  usePageMeta({ title: 'Page not found', description: 'The page you were looking for does not exist.' });
  return (
    <div className="page-shell">
      <section className="not-found container narrow">
        <span className="not-found-icon">
          <Compass size={34} />
        </span>
        <span className="eyebrow">404 · Wrong turn</span>
        <h1>This page is not public either.</h1>
        <p>The link may be broken, or the page may have moved. Head back to the downloader and start with a public URL.</p>
        <Link to="/" className="button button-primary">
          <ArrowLeft size={17} />
          Back to MediaDown
        </Link>
      </section>
    </div>
  );
}
