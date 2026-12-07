// @vitest-environment jsdom
import { StrictMode, act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';
import { render } from '../entry-server.jsx';
import { propertyService } from '../services/propertyService.js';

const safeProperty = {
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
  images: [{ image_url: 'https://images.example.test/sunlit-residence.jpg', is_primary: true }],
  amenities: ['Parking'],
};

let hydratedRoot;
afterEach(async () => {
  if (hydratedRoot) {
    await act(async () => hydratedRoot.unmount());
    hydratedRoot = null;
  }
  document.body.innerHTML = '';
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('prerender hydration', () => {
  it('hydrates a property detail page and keeps its existing login navigation working', async () => {
    window.history.replaceState({}, '', '/properties/72');
    vi.spyOn(propertyService, 'getById').mockResolvedValue({
      property: {
        ...safeProperty,
        owner_name: 'Public Owner Label',
        owner_phone: '5550101010',
        owner_email: 'owner@example.test',
      },
      similar_properties: [],
    });

    const initialData = { property: safeProperty, similar_properties: [] };
    const serverRender = render('/properties/72', initialData);
    const root = document.createElement('div');
    root.id = 'root';
    root.dataset.prerendered = 'true';
    root.innerHTML = serverRender.appHtml;
    document.body.appendChild(root);

    expect(root.textContent).toContain('Sunlit Residence');
    expect(root.textContent).not.toContain('5550101010');
    expect(root.innerHTML).not.toContain('owner@example.test');

    const hydrationErrors = vi.spyOn(console, 'error').mockImplementation(() => {});
    await act(async () => {
      hydratedRoot = hydrateRoot(
        root,
        <StrictMode><App initialData={initialData} deferAuthStorage /></StrictMode>
      );
    });

    expect(root.textContent).toContain('Sunlit Residence');
    expect(hydrationErrors.mock.calls.flat().join(' ')).not.toMatch(/hydration failed|did not match/i);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /save property/i }));
    });
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
  });
});
