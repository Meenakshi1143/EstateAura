import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import SEOHead from '../components/SEOHead';
import contactShareImage from '../assets/images/apt-exterior.jpg';
import listingsShareImage from '../assets/images/hero-villa.jpg';

afterEach(() => {
  cleanup();
  document.head.querySelectorAll(
    'meta[name="description"], meta[name="robots"], meta[name^="twitter:"], meta[property^="og:"], link[rel="canonical"]'
  ).forEach((element) => element.remove());
});

describe('SEOHead', () => {
  it('sets unique public metadata, canonical, and social tags', async () => {
    render(
      <MemoryRouter initialEntries={['/properties/72']}>
        <SEOHead
          title="Villa in Hyderabad | EstateAura"
          description="Villa listing in Hyderabad with three bedrooms."
          canonicalPath="/properties/72"
          image="https://images.example.test/villa.jpg"
        />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(document.title).toBe('Villa in Hyderabad | EstateAura');
      expect(document.querySelector('meta[name="description"]')?.getAttribute('content'))
        .toBe('Villa listing in Hyderabad with three bedrooms.');
    });
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href'))
      .toBe('https://estate-aura-olive.vercel.app/properties/72');
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute('content'))
      .toBe('https://estate-aura-olive.vercel.app/properties/72');
    expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content'))
      .toBe('https://images.example.test/villa.jpg');
    expect(document.querySelector('meta[name="twitter:card"]')?.getAttribute('content'))
      .toBe('summary_large_image');
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('index,follow');
  });

  it('marks private and filtered pages noindex and removes canonical URLs', async () => {
    render(
      <MemoryRouter initialEntries={['/properties?city=Hyderabad']}>
        <SEOHead title="Property Listings | EstateAura" description="Filtered listings." noIndex />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex,follow');
    });
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('meta[property="og:url"]')).toBeNull();
  });

  it.each([
    ['/contact', 'Contact EstateAura | Property Enquiries', contactShareImage],
    ['/properties', 'Property Listings | EstateAura', listingsShareImage],
  ])('publishes an absolute Open Graph and Twitter image for %s', async (path, title, image) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <SEOHead title={title} description="EstateAura public page." canonicalPath={path} image={image} />
      </MemoryRouter>
    );

    const expectedImageUrl = new URL(image, 'https://estate-aura-olive.vercel.app').href;
    await waitFor(() => {
      expect(document.querySelector('meta[property="og:image"]')?.getAttribute('content'))
        .toBe(expectedImageUrl);
      expect(document.querySelector('meta[name="twitter:image"]')?.getAttribute('content'))
        .toBe(expectedImageUrl);
    });
  });
});
