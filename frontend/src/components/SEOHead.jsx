import { createContext, useContext, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const PUBLIC_SITE_ORIGIN = 'https://estate-aura-olive.vercel.app';
export const SEOCollectorContext = createContext(null);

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

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function createSEOMetadata({ title, description, canonicalPath, image, noIndex = false }) {
  let canonical = '';
  if (!noIndex && canonicalPath) {
    try {
      canonical = new URL(canonicalPath, PUBLIC_SITE_ORIGIN).href;
    } catch {
      canonical = '';
    }
  }
  const socialImage = absoluteUrl(image);
  return {
    title: title || 'EstateAura | Real Estate Listings for Sale and Rent',
    description: description || '',
    canonical,
    robots: noIndex ? 'noindex,follow' : 'index,follow',
    image: socialImage,
    imageAlt: socialImage ? (title || 'EstateAura property image') : '',
    ogUrl: canonical,
    twitterCard: socialImage ? 'summary_large_image' : 'summary',
  };
}

export function renderSEOHead(metadata) {
  const meta = metadata && Object.hasOwn(metadata, 'canonical')
    ? metadata
    : createSEOMetadata(metadata || {});
  const tags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    `<meta name="robots" content="${meta.robots}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="EstateAura" />',
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    ...(meta.ogUrl ? [`<meta property="og:url" content="${escapeHtml(meta.ogUrl)}" />`] : []),
    ...(meta.image ? [
      `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
      `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}" />`,
    ] : []),
    `<meta name="twitter:card" content="${meta.twitterCard}" />`,
    `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    ...(meta.image ? [`<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`] : []),
    ...(meta.canonical ? [`<link rel="canonical" href="${escapeHtml(meta.canonical)}" />`] : []),
  ];
  return tags.join('\n    ');
}

export default function SEOHead({
  title,
  description,
  canonicalPath,
  image,
  noIndex = false,
}) {
  const location = useLocation();
  const collector = useContext(SEOCollectorContext);
  const metadata = createSEOMetadata({ title, description, canonicalPath, image, noIndex });

  if (collector) collector.current = metadata;

  useEffect(() => {
    document.title = metadata.title;
    setMeta('meta[name="description"]', 'content', metadata.description);
    setMeta('meta[name="robots"]', 'content', metadata.robots);

    setCanonical(metadata.canonical);

    setMeta('meta[property="og:type"]', 'content', 'website');
    setMeta('meta[property="og:site_name"]', 'content', 'EstateAura');
    setMeta('meta[property="og:title"]', 'content', metadata.title);
    setMeta('meta[property="og:description"]', 'content', metadata.description);
    setMeta('meta[property="og:url"]', 'content', metadata.ogUrl);
    setMeta('meta[property="og:image"]', 'content', metadata.image);
    setMeta('meta[property="og:image:alt"]', 'content', metadata.imageAlt);

    setMeta('meta[name="twitter:card"]', 'content', metadata.twitterCard);
    setMeta('meta[name="twitter:title"]', 'content', metadata.title);
    setMeta('meta[name="twitter:description"]', 'content', metadata.description);
    setMeta('meta[name="twitter:image"]', 'content', metadata.image);
  }, [metadata.title, metadata.description, metadata.canonical, metadata.robots, metadata.image, metadata.imageAlt, metadata.ogUrl, metadata.twitterCard, location.pathname, location.search]);

  return null;
}
