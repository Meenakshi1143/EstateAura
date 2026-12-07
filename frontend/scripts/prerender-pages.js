import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer, loadEnv } from 'vite';
import {
  buildSitemapXml,
  fetchApprovedProperties,
  getSitemapApiBase,
  normalizePropertyId,
} from './generate-sitemap.js';

const FRONTEND_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_SITE_ORIGIN = 'https://estate-aura-olive.vercel.app';
const REQUEST_TIMEOUT_MS = 30000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 300;
const PUBLIC_DETAIL_FIELDS = [
  'id', 'title', 'description', 'property_type', 'listing_type', 'price', 'city',
  'locality', 'address', 'bedrooms', 'bathrooms', 'area_sqft', 'furnishing',
  'status', 'is_featured', 'primary_image', 'created_at', 'updated_at', 'amenities',
];

export function publicPropertyData(property) {
  if (property?.status !== 'APPROVED' || normalizePropertyId(property.id) === null) return null;
  const result = Object.fromEntries(PUBLIC_DETAIL_FIELDS
    .filter((field) => Object.hasOwn(property, field))
    .map((field) => [field, property[field]]));
  result.id = normalizePropertyId(property.id);
  result.images = (Array.isArray(property.images) ? property.images : [])
    .filter((image) => typeof (image?.image_url || image?.file_path) === 'string')
    .map((image) => ({
      image_url: image.image_url || image.file_path,
      is_primary: Boolean(image.is_primary),
    }));
  return result;
}

export function publicPropertySummary(property) {
  const id = normalizePropertyId(property?.id);
  if (property?.status !== 'APPROVED' || id === null) return null;
  return {
    id,
    title: property.title,
    property_type: property.property_type,
    listing_type: property.listing_type,
    price: property.price,
    city: property.city,
    locality: property.locality,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    area_sqft: property.area_sqft,
    furnishing: property.furnishing,
    status: 'APPROVED',
    primary_image: property.primary_image,
  };
}

export function encodeInitialState(data) {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function replaceSeoHead(template, metadata, renderSEOHead) {
  const head = renderSEOHead(metadata);
  return template.replace(
    /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/,
    `<!-- SEO_HEAD_START -->\n    ${head}\n    <!-- SEO_HEAD_END -->`
  );
}

export function replaceRoot(template, appHtml, initialData = null, prerendered = true) {
  const stateScript = initialData
    ? `<script id="ea-prerender-state" type="application/json">${encodeInitialState(initialData)}</script>`
    : '';
  return template.replace(
    /<!-- APP_ROOT_START -->[\s\S]*?<!-- APP_ROOT_END -->/,
    `<!-- APP_ROOT_START --><div id="root"${prerendered ? ' data-prerendered="true"' : ''}>${appHtml}</div>${stateScript}<!-- APP_ROOT_END -->`
  );
}

// The dev server renders imported images as /src/assets/... paths. Those files
// don't exist in the production build, and hydration keeps the server's src
// attributes, so swap each one for its hashed file in dist/assets.
let builtAssetNames = null;
async function rewriteSourceAssetUrls(root, html) {
  if (!html.includes('/src/assets/')) return html;
  if (!builtAssetNames) {
    builtAssetNames = await readdir(resolve(root, 'dist/assets')).catch(() => []);
  }
  return html.replace(/\/src\/assets\/(?:[\w-]+\/)*([\w-]+)\.(\w+)/g, (match, base, ext) => {
    const built = builtAssetNames.find((name) => name.startsWith(`${base}-`) && name.endsWith(`.${ext}`));
    return built ? `/assets/${built}` : match;
  });
}

async function writeRouteHtml(root, template, route, rendered, initialData, renderSEOHead) {
  rendered = { ...rendered, appHtml: await rewriteSourceAssetUrls(root, rendered.appHtml) };
  const html = replaceRoot(replaceSeoHead(template, rendered.metadata, renderSEOHead), rendered.appHtml, initialData);
  const relative = route === '/' ? 'index.html' : `${route.slice(1)}/index.html`;
  const output = resolve(root, 'dist', relative);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, await rewriteSourceAssetUrls(root, html), 'utf8');
  return output;
}

export async function fetchPropertyDetail(apiBase, id, fetchImpl = globalThis.fetch) {
  const url = `${apiBase}/properties/${id}`;
  let lastReason = 'network failure';

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
    try {
      let response;
      try {
        response = await fetchImpl(url, { signal: controller.signal, redirect: 'error' });
      } catch {
        lastReason = timedOut ? 'timeout' : 'network failure';
        if (attempt < MAX_RETRIES) {
          await new Promise((done) => setTimeout(done, RETRY_DELAY_MS));
          continue;
        }
        throw new Error(`Property ${id} detail API unavailable (${lastReason}).`);
      }

      if (response.status === 404) return null;
      if (!response.ok) {
        lastReason = `HTTP ${Number(response.status) || 'error'}`;
        if (response.status >= 500 && response.status <= 599 && attempt < MAX_RETRIES) {
          await new Promise((done) => setTimeout(done, RETRY_DELAY_MS));
          continue;
        }
        throw new Error(`Property ${id} detail API unavailable (${lastReason}).`);
      }

      let payload;
      try {
        payload = await response.json();
      } catch {
        if (timedOut) {
          lastReason = 'timeout';
          if (attempt < MAX_RETRIES) {
            await new Promise((done) => setTimeout(done, RETRY_DELAY_MS));
            continue;
          }
          throw new Error(`Property ${id} detail API unavailable (timeout).`);
        }
        throw new Error(`Property ${id} detail API returned invalid JSON.`);
      }
      if (!payload?.property || typeof payload.property !== 'object') {
        throw new Error(`Property ${id} detail API returned an invalid response.`);
      }
      return payload;
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new Error(`Property ${id} detail API unavailable (${lastReason}).`);
}

async function fetchPublicPropertyList(apiBase) {
  return fetchApprovedProperties(apiBase, {
    timeoutMs: REQUEST_TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
    retryDelayMs: RETRY_DELAY_MS,
    throwOnFailure: true,
  });
}

export async function prerenderSite({
  root = FRONTEND_ROOT,
  apiBase: explicitApiBase = '',
  fetchImpl = globalThis.fetch,
  isVercelBuild = process.env.VERCEL === '1',
} = {}) {
  const env = { ...loadEnv('production', root, 'VITE_'), ...process.env };
  const apiBase = explicitApiBase || getSitemapApiBase(env);
  if (isVercelBuild && !apiBase) {
    throw new Error('Vercel prerender requires VITE_API_BASE_URL or VITE_BACKEND_URL.');
  }

  const template = await readFile(resolve(root, 'dist/index.html'), 'utf8');
  const backendOrigin = env.VITE_BACKEND_URL || (apiBase ? new URL(apiBase).origin : '');
  const vite = await createServer({
    root,
    configFile: resolve(root, 'vite.config.js'),
    mode: 'production',
    appType: 'custom',
    define: backendOrigin
      ? { 'import.meta.env.VITE_BACKEND_URL': JSON.stringify(backendOrigin) }
      : {},
    server: { middlewareMode: true },
  });

  try {
    const [{ render }, { renderSEOHead }] = await Promise.all([
      vite.ssrLoadModule('/src/entry-server.jsx'),
      vite.ssrLoadModule('/src/components/SEOHead.jsx'),
    ]);

    const staticRoutes = ['/', '/about', '/contact'];
    for (const route of staticRoutes) {
      const rendered = render(route);
      await writeRouteHtml(root, template, route, rendered, null, renderSEOHead);
    }

    const shellMetadata = {
      title: 'EstateAura Account | EstateAura',
      description: 'EstateAura account and application page.',
      noIndex: true,
    };
    const shellHtml = replaceRoot(
      replaceSeoHead(template, shellMetadata, renderSEOHead),
      '',
      null,
      false
    );
    await writeFile(resolve(root, 'dist/app-shell.html'), shellHtml, 'utf8');

    const generatedProperties = [];
    if (apiBase && (isVercelBuild || explicitApiBase)) {
      const listed = await fetchPublicPropertyList(apiBase);
      const validIds = [...new Set(listed
        .filter((property) => property?.status === 'APPROVED')
        .map((property) => normalizePropertyId(property?.id))
        .filter((id) => id !== null))];

      for (const id of validIds) {
        const detail = await fetchPropertyDetail(apiBase, id, fetchImpl);
        const property = publicPropertyData(detail?.property);
        if (!property) continue;

        const similar = (Array.isArray(detail.similar_properties) ? detail.similar_properties : [])
          .map(publicPropertySummary)
          .filter(Boolean);
        const initialData = { property, similar_properties: similar };
        const route = `/properties/${id}`;
        const rendered = render(route, initialData);
        if (!rendered.appHtml.includes(`>${escapeHtmlText(property.title)}</h1>`)) {
          throw new Error(`Prerendered property ${id} did not render its listing heading.`);
        }
        const outputPath = await writeRouteHtml(root, template, route, rendered, initialData, renderSEOHead);
        const html = await readFile(outputPath, 'utf8');
        if (!html.includes(`<h1`) || !html.includes(escapeHtmlText(property.title))) {
          throw new Error(`Prerendered property ${id} is missing its title content.`);
        }
        generatedProperties.push(property);
      }
    }

    await writeFile(resolve(root, 'dist/sitemap.xml'), buildSitemapXml(generatedProperties), 'utf8');
    return { propertyIds: generatedProperties.map((property) => property.id) };
  } finally {
    await vite.close();
  }
}

function escapeHtmlText(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  const apiBaseIndex = process.argv.indexOf('--api-base');
  const apiBase = apiBaseIndex >= 0 ? process.argv[apiBaseIndex + 1] : '';
  prerenderSite({ apiBase }).then(({ propertyIds }) => {
    console.log(`EstateAura prerendered ${propertyIds.length} approved property page(s).`);
  }).catch((error) => {
    console.error(`EstateAura prerender failed: ${error.message}`);
    process.exitCode = 1;
  });
}
