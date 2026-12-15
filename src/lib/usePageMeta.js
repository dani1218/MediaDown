import { useEffect } from 'react';

const DEFAULT_DESCRIPTION =
  'One clean downloader for public videos and images from YouTube, Facebook, Instagram, TikTok, X, Pinterest, and Reddit.';
const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://mediadown.app').replace(/\/$/, '');

function setMeta(selector, attribute, value) {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute(attribute, value);
}

function setLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

export function usePageMeta({ title, description = DEFAULT_DESCRIPTION }) {
  useEffect(() => {
    const fullTitle = title ? `${title} — MediaDown` : 'MediaDown — Download Public Social Media Videos & Images';
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const pageUrl = `${SITE_URL}${path === '/' ? '/' : path}`;

    document.title = fullTitle;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', fullTitle);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', pageUrl);
    setMeta('meta[property="og:image"]', 'content', `${SITE_URL}/og-cover.svg`);
    setMeta('meta[name="twitter:title"]', 'content', fullTitle);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[name="twitter:image"]', 'content', `${SITE_URL}/og-cover.svg`);
    setLink('canonical', pageUrl);
  }, [title, description]);
}
