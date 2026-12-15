import { Clock3, History, Trash2, X } from 'lucide-react';
import { PlatformIcon } from '../PlatformIcon';
import { PLATFORM_MAP } from '../../lib/platforms';

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value));
  } catch {
    return '';
  }
}

function displayUrl(value) {
  try {
    const url = new URL(value);
    return `${url.hostname}${url.pathname.length > 1 ? url.pathname : ''}`;
  } catch {
    return value;
  }
}

export function RecentHistory({ items, onSelect, onClear, onRemove }) {
  if (!items.length) return null;

  return (
    <section className="recent-section" aria-labelledby="recent-title">
      <div className="container">
        <div className="recent-card">
          <div className="recent-heading">
            <div>
              <span className="eyebrow">
                <History size={14} />
                On this device
              </span>
              <h2 id="recent-title">Recent links</h2>
            </div>
            <button type="button" className="text-button" onClick={onClear}>
              <Trash2 size={14} />
              Clear history
            </button>
          </div>

          <div className="recent-list">
            {items.map((item) => {
              const platform = PLATFORM_MAP[item.platform];
              return (
                <div className="recent-item" key={item.id}>
                  <button
                    type="button"
                    className="recent-main"
                    onClick={() => onSelect(item)}
                    title="Analyze this link again"
                  >
                    <span
                      className="recent-platform"
                      style={{ '--platform-accent': platform?.accent || '#6d4aff' }}
                    >
                      <PlatformIcon platform={item.platform} size={18} />
                    </span>
                    <span className="recent-copy">
                      <strong>{item.title}</strong>
                      <small>{displayUrl(item.url)}</small>
                    </span>
                    <span className="recent-date">
                      <Clock3 size={12} />
                      {formatDate(item.savedAt)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="recent-remove"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Remove ${item.title} from history`}
                  >
                    <X size={14} />
                  </button>
                </div>
              );
            })}
          </div>
          <p className="recent-note">
            Stored in your browser only. No account or server-side history. <button type="button" onClick={onClear}>Clear now</button>
          </p>
        </div>
      </div>
    </section>
  );
}
