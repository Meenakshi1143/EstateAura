// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import {
  buildSitemapXml,
  fetchApprovedProperties,
  getSitemapApiBase,
  normalizePropertyId,
} from '../../scripts/generate-sitemap.js';

describe('sitemap generation', () => {
  it('includes only approved properties and the fixed public pages', () => {
    const xml = buildSitemapXml([
      { id: 17, status: 'APPROVED', updated_at: '2026-11-12T13:00:00Z' },
      { id: '18', status: 'APPROVED' },
      { id: 28, status: 'PENDING' },
      { id: 19, status: 'REJECTED' },
      { id: 'bad-id', status: 'APPROVED' },
    ]);

    expect(xml).toContain('<loc>https://estate-aura-olive.vercel.app/</loc>');
    expect(xml).toContain('<loc>https://estate-aura-olive.vercel.app/about</loc>');
    expect(xml).toContain('<loc>https://estate-aura-olive.vercel.app/contact</loc>');
    expect(xml).toContain('<loc>https://estate-aura-olive.vercel.app/properties/17</loc>');
    expect(xml).toContain('<loc>https://estate-aura-olive.vercel.app/properties/18</loc>');
    expect(xml).toContain('<lastmod>2026-11-12</lastmod>');
    expect(xml).not.toContain('/properties/28');
    expect(xml).not.toContain('/properties/19');
    expect(xml).not.toContain('/properties/NaN');
  });

  it('accepts only positive safe integer IDs and strictly formatted integer strings', () => {
    expect(normalizePropertyId(1)).toBe(1);
    expect(normalizePropertyId(Number.MAX_SAFE_INTEGER)).toBe(Number.MAX_SAFE_INTEGER);
    expect(normalizePropertyId('42')).toBe(42);

    for (const id of [true, false, null, undefined, 0, -1, 1.5, NaN, Infinity, {}, []]) {
      expect(normalizePropertyId(id)).toBeNull();
    }
    for (const id of ['', '0', '-2', '+2', '02', '2.0', '2e1', ' 2', '2 ', 'abc', '9007199254740992']) {
      expect(normalizePropertyId(id)).toBeNull();
    }
  });

  it('skips malformed approved records without emitting their property URLs', () => {
    const xml = buildSitemapXml([
      { id: true, status: 'APPROVED' },
      { id: null, status: 'APPROVED' },
      { id: 0, status: 'APPROVED' },
      { id: -4, status: 'APPROVED' },
      { id: 2.5, status: 'APPROVED' },
      { status: 'APPROVED' },
    ]);

    expect(xml).not.toContain('/properties/');
  });

  it('retrieves all result pages from the public API and filters status defensively', async () => {
    const fetchMock = vi.fn(async (url) => {
      const page = Number(new URL(url).searchParams.get('page'));
      const properties = page === 1
        ? [{ id: 21, status: 'APPROVED' }, { id: 22, status: 'PENDING' }]
        : [{ id: 23, status: 'APPROVED' }];
      return {
        ok: true,
        json: async () => ({ properties, pagination: { pages: 2 } }),
      };
    });

    const properties = await fetchApprovedProperties('https://api.example.test/api', {
      fetchImpl: fetchMock,
      timeoutMs: 100,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(properties.map(({ id }) => id)).toEqual([21, 23]);
    expect(properties.every(({ status }) => status === 'APPROVED')).toBe(true);
  });

  it('falls back to static URLs when the Render API is unavailable without inventing property URLs', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('backend unavailable'));
    const properties = await fetchApprovedProperties('https://estate-aura-api.onrender.com/api', {
      fetchImpl: fetchMock,
      timeoutMs: 100,
    });
    const xml = buildSitemapXml(properties);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(properties).toEqual([]);
    expect(xml).toContain('https://estate-aura-olive.vercel.app/');
    expect(xml).toContain('https://estate-aura-olive.vercel.app/about');
    expect(xml).toContain('https://estate-aura-olive.vercel.app/contact');
    expect(xml).not.toContain('/properties/');
  });

  it('never calls local or non-HTTPS API addresses from the sitemap generator', async () => {
    expect(getSitemapApiBase({ VITE_API_BASE_URL: 'http://127.0.0.1:5000/api' })).toBe('');
    expect(getSitemapApiBase({ VITE_API_BASE_URL: 'https://localhost/api' })).toBe('');
    expect(getSitemapApiBase({ VITE_API_BASE_URL: 'https://api.example.test/api' })).toBe(
      'https://api.example.test/api'
    );
  });
});
