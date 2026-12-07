import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SITE_ORIGIN = 'https://estate-aura-olive.vercel.app';
const STATIC_PATHS = ['/', '/about', '/contact'];
const PAGE_SIZE = 50;
const MAX_PAGES = 1000;
const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_RETRY_DELAY_MS = 300;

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

function withApiPath(value) {
  const configuredBase = normalizeApiBase(value);
  if (!configuredBase) return '';
  // Both variables may contain either the backend origin or its /api base.
  // Collapse repeated trailing /api segments before using the properties path.
  const baseWithoutDuplicateApi = configuredBase.replace(/(?:\/api)+$/i, '');
  return `${baseWithoutDuplicateApi}/api`;
}

export function getSitemapApiBase(env = {}) {
  return withApiPath(env.VITE_API_BASE_URL) || withApiPath(env.VITE_BACKEND_URL);
}

class SitemapRequestError extends Error {
  constructor(reason, { status, transient = false } = {}) {
    super(reason);
    this.name = 'SitemapRequestError';
    this.reason = reason;
    this.status = status;
    this.transient = transient;
  }
}

async function fetchJsonWithTimeout(fetchImpl, url, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    let response;
    try {
      response = await fetchImpl(url, { signal: controller.signal, redirect: 'error' });
    } catch {
      if (timedOut) throw new SitemapRequestError('timeout', { transient: true });
      throw new SitemapRequestError('network failure', { transient: true });
    }

    if (!response.ok) {
      const status = Number(response.status) || 0;
      throw new SitemapRequestError(`HTTP ${status || 'error'}`, {
        status,
        transient: status >= 500 && status <= 599,
      });
    }

    try {
      return await response.json();
    } catch {
      if (timedOut) throw new SitemapRequestError('timeout', { transient: true });
      throw new SitemapRequestError('invalid JSON');
    }
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchApprovedProperties(apiBase, {
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxRetries = DEFAULT_MAX_RETRIES,
  retryDelayMs = DEFAULT_RETRY_DELAY_MS,
  logger = console,
  throwOnFailure = false,
} = {}) {
  const safeBase = withApiPath(apiBase);
  if (!safeBase || typeof fetchImpl !== 'function') return [];
  const retryLimit = Number.isFinite(maxRetries)
    ? Math.min(DEFAULT_MAX_RETRIES, Math.max(0, Math.floor(maxRetries)))
    : DEFAULT_MAX_RETRIES;

  try {
    const approved = [];
    let pageCount = 1;
    for (let page = 1; page <= pageCount; page += 1) {
      const url = new URL(`${safeBase}/properties`);
      url.searchParams.set('page', String(page));
      url.searchParams.set('per_page', String(PAGE_SIZE));
      let result;
      for (let attempt = 0; ; attempt += 1) {
        try {
          result = await fetchJsonWithTimeout(fetchImpl, url, timeoutMs);
          break;
        } catch (error) {
          if (!error.transient || attempt >= retryLimit) throw error;
          await new Promise((resolveDelay) => setTimeout(resolveDelay, retryDelayMs));
        }
      }
      if (!Array.isArray(result?.properties) || !Number.isInteger(result?.pagination?.pages)) {
        throw new SitemapRequestError('invalid response structure');
      }
      pageCount = result.pagination.pages;
      if (pageCount < 0 || pageCount > MAX_PAGES) {
        throw new SitemapRequestError('invalid response structure');
      }
      approved.push(...result.properties.filter((property) => (
        property?.status === 'APPROVED' && normalizePropertyId(property.id) !== null
      )));
    }

    const unique = new Map();
    for (const property of approved) unique.set(normalizePropertyId(property.id), property);
    return [...unique.values()];
  } catch (error) {
    if (throwOnFailure) throw error;
    // A failed or sleeping backend produces a valid static-only sitemap. Never
    // fabricate property IDs or infer listings when the public API is missing.
    logger.warn(`EstateAura sitemap: property API unavailable (${error.reason || 'request failed'}); using static URLs only.`);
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
