import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const PUBLIC_SITE_ORIGIN = 'https://estate-aura-olive.vercel.app';

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);
  if (!value) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    const name = selector.match(/\[name="([^"]+)"\]/)?.[1];
    const property = selector.match(/\[property="([^"]+)"\]/)?.[1];
    if (name) element.setAttribute('name', name);
    if (property) element.setAttribute('property', property);
    document.head.appendChild(element);
  }
  element.setAttribute(attribute, value);
}

function setCanonical(url) {
  let element = document.head.querySelector('link[rel="canonical"]');
  if (!url) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', url);
}

function absoluteUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value, PUBLIC_SITE_ORIGIN);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    return url.href;
  } catch {
    return '';
  }
}

export default function SEOHead({
  title,
  description,
  canonicalPath,
  image,
  noIndex = false,
}) {
  const location = useLocation();

  useEffect(() => {
    document.title = title;
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[name="robots"]', 'content', noIndex ? 'noindex,follow' : 'index,follow');

    const canonical = !noIndex && canonicalPath
      ? new URL(canonicalPath, PUBLIC_SITE_ORIGIN).href
      : '';
    setCanonical(canonical);

    setMeta('meta[property="og:type"]', 'content', 'website');
    setMeta('meta[property="og:site_name"]', 'content', 'EstateAura');
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', canonical || '');
    setMeta('meta[property="og:image"]', 'content', absoluteUrl(image));
    setMeta('meta[property="og:image:alt"]', 'content', image ? title : '');

    const card = image ? 'summary_large_image' : 'summary';
    setMeta('meta[name="twitter:card"]', 'content', card);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('meta[name="twitter:image"]', 'content', absoluteUrl(image));
  }, [title, description, canonicalPath, image, noIndex, location.pathname, location.search]);

  return null;
}
