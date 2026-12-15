import { Link } from 'react-router-dom';

export function Logo({ compact = false }) {
  return (
    <Link to="/" className="brand" aria-label="MediaDown home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="M16 6.5v13.2m0 0 5.1-5.1M16 19.7l-5.1-5.1M7.8 22.3v2.2c0 .8.7 1.5 1.5 1.5h13.4c.8 0 1.5-.7 1.5-1.5v-2.2"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact ? (
        <span className="brand-word">
          Media<span>Down</span>
        </span>
      ) : null}
    </Link>
  );
}
