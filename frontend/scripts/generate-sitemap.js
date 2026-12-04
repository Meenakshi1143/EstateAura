import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SITE_ORIGIN = 'https://estate-aura-olive.vercel.app';
const STATIC_PATHS = ['/', '/about', '/contact'];
const PAGE_SIZE = 50;
const MAX_PAGES = 1000;

export function normalizePropertyId(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function normalizeApiBase(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return '';
    const host = url.hostname.toLowerCase();
    if (
      host === 'localhost' || host.endsWith('.localhost') || host === '::1' ||
      /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) return '';
    const path = url.pathname.replace(/\/+$/, '');
    return `${url.origin}${path}`;
  } catch {
    return '';
  }
}

export function getSitemapApiBase(env = {}) {
  const apiBase = normalizeApiBase(env.VITE_API_BASE_URL);
  if (apiBase) return apiBase;
  const backendBase = normalizeApiBase(env.VITE_BACKEND_URL);
  if (!backendBase) return '';
  return backendBase.endsWith('/api') ? backendBase : `${backendBase}/api`;
}

async function fetchJsonWithTimeout(fetchImpl, url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) throw new Error('Public properties API returned an unsuccessful response.');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchApprovedProperties(apiBase, {
  fetchImpl = globalThis.fetch,
  timeoutMs = 12000,
} = {}) {
  const safeBase = normalizeApiBase(apiBase);
  if (!safeBase || typeof fetchImpl !== 'function') return [];

  try {
    const approved = [];
    let pageCount = 1;
    for (let page = 1; page <= pageCount; page += 1) {
      const url = new URL(`${safeBase}/properties`);
      url.searchParams.set('page', String(page));
      url.searchParams.set('per_page', String(PAGE_SIZE));
      const result = await fetchJsonWithTimeout(fetchImpl, url, timeoutMs);
      if (!Array.isArray(result?.properties) || !Number.isInteger(result?.pagination?.pages)) {
        throw new Error('Public properties API returned an invalid sitemap response.');
      }
      pageCount = result.pagination.pages;
      if (pageCount < 0 || pageCount > MAX_PAGES) {
        throw new Error('Public properties API returned an invalid page count.');
      }
      approved.push(...result.properties.filter((property) => (
        property?.status === 'APPROVED' && normalizePropertyId(property.id) !== null
      )));
    }

    const unique = new Map();
    for (const property of approved) unique.set(normalizePropertyId(property.id), property);
    return [...unique.values()];
  } catch {
    // A failed or sleeping backend produces a valid static-only sitemap. Never
    // fabricate property IDs or infer listings when the public API is missing.
    return [];
  }
}

function propertyLastModified(property) {
  const candidate = property.updated_at || property.created_at;
  if (!candidate) return '';
  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function buildSitemapXml(properties = []) {
  const entries = STATIC_PATHS.map((path) => ({ url: new URL(path, SITE_ORIGIN).href }));
  for (const property of properties) {
    const id = normalizePropertyId(property?.id);
    if (property?.status !== 'APPROVED' || id === null) continue;
    entries.push({
      url: new URL(`/properties/${id}`, SITE_ORIGIN).href,
      lastmod: propertyLastModified(property),
    });
  }

  const urls = entries.map(({ url, lastmod }) => (
    `  <url><loc>${escapeXml(url)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`
  )).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export async function generateSitemap({ root = process.cwd(), env = process.env, fetchImpl = globalThis.fetch } = {}) {
  let properties = [];
  // Local builds and tests never call the backend. Vercel builds may fetch the
  // public approved-listing endpoint; no database URL or credentials are used.
  if (env.VERCEL === '1') {
    const apiBase = getSitemapApiBase(env);
    properties = await fetchApprovedProperties(apiBase, { fetchImpl });
    if (!properties.length && apiBase) {
      console.warn('EstateAura sitemap: public property data was unavailable; generated the static pages only.');
    }
  }

  const outputDirectory = resolve(root, 'dist');
  await mkdir(outputDirectory, { recursive: true });
  const outputPath = resolve(outputDirectory, 'sitemap.xml');
  await writeFile(outputPath, buildSitemapXml(properties), 'utf8');
  return { outputPath, propertyCount: properties.length };
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';
if (import.meta.url === invokedPath) {
  generateSitemap().then(({ propertyCount }) => {
    console.log(`EstateAura sitemap generated with ${propertyCount} approved property URL(s).`);
  }).catch(() => {
    // An output filesystem error should fail the build; API errors are handled above.
    console.error('EstateAura sitemap could not be written.');
    process.exitCode = 1;
  });
}
