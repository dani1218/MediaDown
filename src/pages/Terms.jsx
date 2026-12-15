import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'support@mediadown.app';

export function Terms() {
  usePageMeta({
    title: 'Terms of Service',
    description:
      'The acceptable use rules for MediaDown, including copyright, platform terms, prohibited access controls, and service limits.',
  });

  return (
    <div className="page-shell">
      <section className="page-hero">
        <div className="container narrow">
          <span className="eyebrow">
            <Scale size={14} />
            Legal
          </span>
          <h1>Terms of service</h1>
          <p>
            These terms describe acceptable use of MediaDown. By using the service, you agree to use it only for public
            media you are entitled to download.
          </p>
          <span className="updated-badge">Last updated: December 13, 2026</span>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container legal-layout">
          <nav className="legal-toc card" aria-label="On this page">
            <span>On this page</span>
            <a href="#agreement">Agreement</a>
            <a href="#permitted">Permitted use</a>
            <a href="#prohibited">Prohibited use</a>
            <a href="#copyright">Copyright</a>
            <a href="#platforms">Platform terms</a>
            <a href="#availability">Availability</a>
            <a href="#liability">Liability</a>
            <a href="#changes">Changes</a>
          </nav>

          <article className="legal-content card">
            <section id="agreement">
              <h2>1. Agreement</h2>
              <p>
                MediaDown is a self-hostable software application for analyzing and downloading supported public media.
                These terms apply to your use of this deployment. If you do not agree, do not use the service.
              </p>
            </section>

            <section id="permitted">
              <h2>2. Permitted use</h2>
              <ul>
                <li>Downloading public content that you own or have explicit permission to save and reuse.</li>
                <li>Using downloaded media in ways permitted by the creator, the platform, and applicable law.</li>
                <li>Personal, editorial, educational, or archival uses that are lawful in your jurisdiction.</li>
                <li>Testing and self-hosting the software in compliance with its license and these terms.</li>
              </ul>
            </section>

            <section id="prohibited">
              <h2>3. Prohibited use</h2>
              <p>You may not use MediaDown to:</p>
              <ul>
                <li>Access private, friends-only, subscriber-only, age-gated, or otherwise restricted content.</li>
                <li>Bypass authentication, paywalls, DRM, regional restrictions, or platform access controls.</li>
                <li>Remove, obscure, or alter watermarks, creator handles, or attribution.</li>
                <li>Infringe copyright, trademark, privacy, publicity, or other rights.</li>
                <li>Harass, stalk, dox, or build profiles of individuals.</li>
                <li>Download or distribute unlawful, exploitative, or non-consensual content.</li>
                <li>Overload, scrape at scale, reverse engineer rate limits, or disrupt the service or a platform.</li>
                <li>Resell the service as though it were an official platform product or imply endorsement.</li>
              </ul>
            </section>

            <section id="copyright">
              <h2>4. Copyright and intellectual property</h2>
              <p>
                You retain no ownership of content merely because you can download it. Videos, images, music, and other
                media remain the property of their respective creators and rights holders. Your download does not grant
                a license to reproduce, publish, monetize, or redistribute that content.
              </p>
              <p>
                MediaDown does not host user media and does not maintain a permanent archive. If you believe content is
                being used improperly, contact the platform where it is published and the operator of this deployment at{' '}
                <a href={`mailto:${CONTACT_EMAIL}?subject=MediaDown%20copyright%20concern`}>{CONTACT_EMAIL}</a>.
              </p>
              <p id="copyright">
                Copyright concerns should identify the original work, the relevant MediaDown link or request details,
                your relationship to the rights holder, and the action requested. The operator may decline requests
                that are incomplete or lack a legal basis.
              </p>
            </section>

            <section id="platforms">
              <h2>5. Platform terms</h2>
              <p>
                Your use of YouTube, Facebook, Instagram, TikTok, X, Pinterest, Reddit, and any other platform remains
                governed by that platform’s terms and policies. MediaDown does not grant permission to violate those
                terms. Some platforms do not permit downloading content, even when it is publicly viewable.
              </p>
              <p>
                MediaDown does not use official platform download APIs unless a deployment explicitly configures one.
                Availability depends on what each platform publicly exposes and can change without notice.
              </p>
            </section>

            <section id="availability">
              <h2>6. Availability and limitations</h2>
              <p>
                The service is provided on an “as is” and “as available” basis. Links may fail because content is
                deleted, private, region-restricted, rate-limited, unsupported, or changed by the platform. MediaDown
                does not guarantee that any specific post, quality, format, or resolution will be available.
              </p>
              <p>
                Rate limits, file-size caps, queue limits, and temporary storage expiry apply. The operator may modify,
                suspend, or discontinue the service at any time.
              </p>
            </section>

            <section id="liability">
              <h2>7. Disclaimer and liability</h2>
              <p>
                To the maximum extent permitted by law, the operator is not liable for indirect, incidental, special,
                consequential, or punitive damages, or for lost data, lost profits, or claims arising from your use of
                downloaded media. You are solely responsible for how you use the service and the content you access.
              </p>
              <p>
                You agree to indemnify the operator against claims arising from your violation of these terms, third-party
                rights, or applicable law.
              </p>
            </section>

            <section id="changes">
              <h2>8. Changes and contact</h2>
              <p>
                These terms may be updated as the service evolves. The date above identifies the current version.
                Continued use after an update means you accept the revised terms.
              </p>
              <p>
                Questions can be sent to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or through the{' '}
                <Link to="/contact">contact page</Link>.
              </p>
            </section>
          </article>
        </div>
      </section>
    </div>
  );
}
