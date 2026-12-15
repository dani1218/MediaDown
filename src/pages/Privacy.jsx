import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'support@mediadown.app';

export function Privacy() {
  usePageMeta({
    title: 'Privacy Policy',
    description:
      'How MediaDown handles links, temporary media files, server logs, rate limiting, and browser-local history.',
  });

  return (
    <div className="page-shell">
      <section className="page-hero">
        <div className="container narrow">
          <span className="eyebrow">
            <ShieldCheck size={14} />
            Legal
          </span>
          <h1>Privacy policy</h1>
          <p>
            MediaDown is designed to process as little data as possible. This policy explains what passes through the
            service, what stays in your browser, and what is deleted.
          </p>
          <span className="updated-badge">Last updated: December 13, 2026</span>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container legal-layout">
          <nav className="legal-toc card" aria-label="On this page">
            <span>On this page</span>
            <a href="#overview">Overview</a>
            <a href="#data">Data we process</a>
            <a href="#local">Browser storage</a>
            <a href="#files">Temporary files</a>
            <a href="#sharing">Third parties</a>
            <a href="#security">Security</a>
            <a href="#rights">Your choices</a>
            <a href="#contact">Contact</a>
          </nav>

          <article className="legal-content card">
            <section id="overview">
              <h2>1. Overview</h2>
              <p>
                MediaDown is a downloader for supported public social media content. It does not require an account and
                does not maintain a library of downloaded media. When you submit a URL, the server processes it long
                enough to read public metadata, prepare an authorized download, and stream it to your device.
              </p>
              <p>
                The operator of this deployment is responsible for its configuration. If you are using a self-hosted
                instance, contact that operator for deployment-specific policies.
              </p>
            </section>

            <section id="data">
              <h2>2. Data we process</h2>
              <ul>
                <li>
                  <strong>Submitted URLs and public metadata.</strong> The URL is sent to the backend, validated, and
                  used to retrieve public title, thumbnail, duration, format, and media information.
                </li>
                <li>
                  <strong>Technical request data.</strong> IP address, request path, status code, timestamps, and a
                  request ID may appear in short-lived operational logs. IP addresses are used in memory for rate
                  limiting and abuse prevention.
                </li>
                <li>
                  <strong>Temporary download data.</strong> A prepared media file and its filename exist on the server
                  only for a short window while you save it.
                </li>
              </ul>
              <p>
                MediaDown does not ask for your social media credentials, session cookies, email address, or payment
                information. There are no user accounts, advertising profiles, or analytics scripts in the application.
              </p>
            </section>

            <section id="local">
              <h2>3. Browser storage</h2>
              <p>
                Two preferences are stored in your browser’s local storage: your light or dark theme choice, and an
                optional list of up to six recent links. Recent links contain the URL, media title, platform, and a
                timestamp. They never leave your browser as a history record and can be removed at any time with “Clear
                history” on the home page.
              </p>
              <p>
                You can also clear this data by clearing site data in your browser settings. The downloader remains
                functional if local storage is unavailable.
              </p>
            </section>

            <section id="files">
              <h2>4. Temporary files and retention</h2>
              <p>
                Prepared media is written to a private temporary directory, streamed to you after a tokenized request,
                and deleted automatically. By default, download jobs expire after 15 minutes and analysis previews after
                10 minutes. Cleanup also runs periodically and on server restart.
              </p>
              <p>
                MediaDown does not intentionally keep a copy of downloaded content after cleanup. If a file cannot be
                delivered, it is still subject to the same expiry and cleanup process.
              </p>
            </section>

            <section id="sharing">
              <h2>5. Third-party platforms and sharing</h2>
              <p>
                To process a link, the server contacts the relevant social platform and its media delivery network.
                Those services may log the server’s requests under their own privacy policies. MediaDown does not sell
                personal data or share it with advertisers.
              </p>
              <p>
                The application bundles its fonts locally and does not load third-party analytics, advertising, or
                tracking pixels. If a deployment operator adds external services, they are responsible for disclosing
                them.
              </p>
            </section>

            <section id="security">
              <h2>6. Security</h2>
              <p>
                The backend validates URLs against platform allowlists, blocks private and loopback network targets,
                rate-limits requests, limits request and download sizes, and uses hard-to-guess download tokens.
                Temporary media is served with a short-lived token and is not listed publicly.
              </p>
              <p>
                No system is perfectly secure. Do not submit sensitive, confidential, or private URLs. MediaDown is
                intended for public content only.
              </p>
            </section>

            <section id="rights">
              <h2>7. Your choices</h2>
              <ul>
                <li>Clear recent links at any time from the home page or your browser settings.</li>
                <li>Use the site without downloading anything; previews still require server processing.</li>
                <li>Avoid submitting URLs that contain personal information in query parameters.</li>
                <li>Contact the operator to ask about operational logs or this deployment’s retention settings.</li>
              </ul>
              <p>
                The service is not directed to children under 13, and we do not knowingly collect personal information
                from children.
              </p>
            </section>

            <section id="changes">
              <h2>8. Changes to this policy</h2>
              <p>
                This policy may be updated as the application changes. The “last updated” date above reflects the
                current version. Material changes should be communicated by the deployment operator where appropriate.
              </p>
            </section>

            <section id="contact">
              <h2>9. Contact</h2>
              <p>
                Privacy questions can be sent to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or through the{' '}
                <Link to="/contact">contact page</Link>.
              </p>
            </section>
          </article>
        </div>
      </section>
    </div>
  );
}
