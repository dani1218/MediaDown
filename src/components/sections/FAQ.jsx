import { useState } from 'react';
import { ChevronDown, MessageCircleQuestion } from 'lucide-react';

const FAQS = [
  {
    question: 'What can I download with MediaDown?',
    answer:
      'You can download supported public videos and images from YouTube, Facebook, Instagram, TikTok, X, Pinterest, and Reddit. Available formats and qualities depend entirely on what each platform exposes for a public link.',
  },
  {
    question: 'Is MediaDown free? Do I need an account?',
    answer:
      'Yes, the downloader is free to use and does not require registration. There are no accounts, subscriptions, or email walls. Server-side rate limits apply to keep the service available for everyone.',
  },
  {
    question: 'Can I download private, friends-only, or age-restricted content?',
    answer:
      'No. MediaDown only works with public content. We do not sign in, use your cookies, bypass privacy settings, or access protected accounts. Private, members-only, and age-restricted posts will return a clear error instead.',
  },
  {
    question: 'Are watermarks removed?',
    answer:
      'No. MediaDown preserves platform watermarks and creator attribution. For TikTok, the original watermarked source is preferred whenever the platform exposes it. Attributions should remain intact when you share media.',
  },
  {
    question: 'Why did a link that used to work fail?',
    answer:
      'Posts can be deleted, made private, region-restricted, or rate-limited at any time. Platforms also change their public media endpoints. When that happens, MediaDown reports the limitation instead of pretending the download succeeded. Try the link again later or choose a different public post.',
  },
  {
    question: 'Where are my downloaded files stored?',
    answer:
      'They go directly to your device. MediaDown does not permanently host media. Temporary server files are created only to prepare a stream and are automatically deleted after a short expiry window.',
  },
  {
    question: 'Is my recent download history private?',
    answer:
      'Yes. Recent links are stored only in your browser’s local storage. They are never sent to our servers as history, and you can clear them with one click. We do not maintain user accounts or download archives.',
  },
  {
    question: 'What formats and resolutions are supported?',
    answer:
      'Video options commonly include MP4 and WebM with quality levels from 360p to 4K when the source provides them. Images are downloaded in their available original format, such as JPG or WebP. MediaDown does not offer audio-only extraction.',
  },
  {
    question: 'Is it legal to download social media content?',
    answer:
      'Downloading is not automatically permitted. You should only save content you own or have explicit permission to use, and you must follow the platform’s terms and applicable copyright law. MediaDown is a tool, not a license to reuse someone else’s work.',
  },
  {
    question: 'Why do Instagram or TikTok sometimes fail?',
    answer:
      'Those platforms frequently require authentication or change their media delivery for public content. MediaDown intentionally does not bypass those controls. If the platform does not expose a public downloadable file, the app tells you so.',
  },
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section className="section faq-section" id="faq" aria-labelledby="faq-title">
      <div className="container faq-layout">
        <div className="faq-intro">
          <span className="eyebrow">Straight answers</span>
          <h2 id="faq-title">Frequently asked questions</h2>
          <p>
            Everything about supported media, privacy, platform limits, and responsible use. If something is still unclear,
            <a href="/contact"> contact us</a>.
          </p>
          <div className="faq-illustration" aria-hidden="true">
            <span className="faq-icon-wrap">
              <MessageCircleQuestion size={28} />
            </span>
            <span className="faq-bubble">Public links only</span>
            <span className="faq-bubble is-alt">No fake downloads</span>
          </div>
        </div>

        <div className="faq-list">
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div className={`faq-item ${isOpen ? 'is-open' : ''}`} key={item.question}>
                <h3>
                  <button
                    type="button"
                    className="faq-question"
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${index}`}
                    id={`faq-question-${index}`}
                    onClick={() => setOpenIndex(isOpen ? -1 : index)}
                  >
                    <span>{item.question}</span>
                    <ChevronDown size={18} className="faq-chevron" />
                  </button>
                </h3>
                <div
                  className="faq-answer"
                  id={`faq-answer-${index}`}
                  role="region"
                  aria-labelledby={`faq-question-${index}`}
                  hidden={!isOpen}
                >
                  <p>{item.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
