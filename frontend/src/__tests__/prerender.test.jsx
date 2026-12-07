// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { render } from '../entry-server.jsx';
import { renderSEOHead } from '../components/SEOHead.jsx';
import {
  encodeInitialState,
  fetchPropertyDetail,
  publicPropertyData,
  publicPropertySummary,
  replaceRoot,
} from '../../scripts/prerender-pages.js';

const propertyFixture = {
  id: 72,
  title: 'Sunlit Residence',
  description: 'A spacious family residence near Jubilee Hills.',
  property_type: 'Apartment',
  listing_type: 'Buy',
  price: 12500000,
  city: 'Hyderabad',
  locality: 'Jubilee Hills',
  address: 'Road 12',
  bedrooms: 3,
  bathrooms: 3,
  area_sqft: 2200,
  furnishing: 'Furnished',
  status: 'APPROVED',
  primary_image: 'https://images.example.test/sunlit-residence.jpg',
  owner_name: 'PRIVATE OWNER NAME',
  owner_phone: 'PRIVATE PHONE 1234567890',
  owner_email: 'private-owner@example.test',
  user_id: 900,
  owner_role: 'ADMIN',
  access_token: 'private-token-value',
  images: [
    {
      id: 77,
      property_id: 72,
      file_path: 'https://images.example.test/sunlit-residence.jpg',
      image_url: 'https://images.example.test/sunlit-residence.jpg',
      public_id: 'private-storage-id',
      is_primary: true,
      display_order: 0,
    },
  ],
  amenities: ['Parking', 'Lift'],
};

describe('Vite prerender support', () => {
  it('renders real approved property content and route metadata in server HTML', () => {
    const safeProperty = publicPropertyData(propertyFixture);
    const { appHtml, metadata } = render('/properties/72', {
      property: safeProperty,
      similar_properties: [],
    });
    const head = renderSEOHead(metadata);

    expect(appHtml).toContain('Sunlit Residence');
    expect(appHtml).toMatch(/<h1[^>]*>Sunlit Residence<\/h1>/);
    expect(appHtml).toContain('A spacious family residence near Jubilee Hills.');
    expect(appHtml).toContain('Jubilee Hills');
    expect(appHtml).toContain('https://images.example.test/sunlit-residence.jpg');
    expect(metadata.title).toBe('Sunlit Residence in Hyderabad | EstateAura');
    expect(metadata.canonical).toBe('https://estate-aura-olive.vercel.app/properties/72');
    expect(head).toContain('name="description"');
    expect(head).toContain('property="og:title"');
    expect(head).toContain('property="og:image"');
    expect(head).toContain('https://estate-aura-olive.vercel.app/properties/72');
    expect(appHtml).not.toContain('PRIVATE OWNER NAME');
    expect(appHtml).not.toContain('PRIVATE PHONE');
    expect(appHtml).not.toContain('private-owner@example.test');
    expect(appHtml).not.toContain('private-token-value');
    expect(JSON.stringify(safeProperty)).not.toContain('private-storage-id');
  });

  it('renders route-specific SEO metadata for home, about, and contact pages', () => {
    const routes = [
      ['/', 'EstateAura | Real Estate Listings for Sale and Rent'],
      ['/about', 'About EstateAura | Real Estate Marketplace'],
      ['/contact', 'Contact EstateAura | Property Enquiries'],
    ];
    for (const [route, expectedTitle] of routes) {
      const { metadata } = render(route);
      expect(metadata.title).toBe(expectedTitle);
      expect(metadata.canonical).toBe(`https://estate-aura-olive.vercel.app${route === '/' ? '/' : route}`);
      expect(metadata.robots).toBe('index,follow');
    }
  });

  it('omits pending, rejected, missing, and malformed property IDs', () => {
    expect(publicPropertyData({ ...propertyFixture, status: 'PENDING' })).toBeNull();
    expect(publicPropertyData({ ...propertyFixture, status: 'REJECTED' })).toBeNull();
    expect(publicPropertyData({ ...propertyFixture, id: true })).toBeNull();
    expect(publicPropertyData({ ...propertyFixture, id: 0 })).toBeNull();
    expect(publicPropertyData({ ...propertyFixture, id: 1.25 })).toBeNull();
    expect(publicPropertyData({ ...propertyFixture, id: 'bad-id' })).toBeNull();
    expect(publicPropertySummary({ ...propertyFixture, status: 'PENDING' })).toBeNull();
    expect(publicPropertySummary({ ...propertyFixture, id: -5 })).toBeNull();
  });

  it('safely escapes prerender state against script-tag injection', () => {
    const serialized = encodeInitialState({ title: '</script><script>alert(1)</script>' });
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script\\u003e');
  });

  it('replaces a prior prerendered root through its stable template marker', async () => {
    const existing = '<!-- APP_ROOT_START --><div id="root" data-prerendered="true"><p>Old page</p></div><script id="ea-prerender-state" type="application/json">{"old":true}</script><!-- APP_ROOT_END -->';
    const replaced = replaceRoot(existing, '<h1>New page</h1>');
    expect(replaced).toContain('<h1>New page</h1>');
    expect(replaced).not.toContain('Old page');
    expect(replaced).not.toContain('"old"');
  });

  it('treats a missing public property detail as unavailable', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    await expect(fetchPropertyDetail('https://api.example.test/api', 72, fetchMock)).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('writes route metadata as noindex for the private app shell and keeps unknown paths outside rewrites', async () => {
    const configPath = fileURLToPath(new URL('../../vercel.json', import.meta.url));
    const config = JSON.parse(await readFile(configPath, 'utf8'));
    const shellHead = renderSEOHead({ title: 'Account | EstateAura', description: 'Account page.', noIndex: true });

    expect(shellHead).toContain('name="robots" content="noindex,follow"');
    expect(shellHead).not.toContain('rel="canonical"');
    expect(config.rewrites.every(({ destination }) => destination === '/app-shell.html')).toBe(true);
    expect(config.rewrites.some(({ source }) => source === '/(.*)')).toBe(false);

    const robotsPath = fileURLToPath(new URL('../../public/robots.txt', import.meta.url));
    const robots = await readFile(robotsPath, 'utf8');
    expect(robots).toContain('Sitemap: https://estate-aura-olive.vercel.app/sitemap.xml');
  });
});
