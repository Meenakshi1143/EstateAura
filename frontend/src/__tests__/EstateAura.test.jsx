import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { AuthContext } from '../context/AuthContext';
import { FavouritesContext } from '../context/FavouritesContext';
import { ToastProvider } from '../context/ToastContext';
import { propertyService } from '../services/propertyService';
import { authService } from '../services/authService';
import PropertyCard from '../components/PropertyCard';
import ImageLightbox from '../components/ImageLightbox';

vi.mock('../services/propertyService', () => ({
  propertyService: {
    list: vi.fn(),
    getById: vi.fn(),
    getMyListings: vi.fn(),
    getAmenities: vi.fn(),
  },
}));

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

function renderWithProviders(
  ui,
  {
    route = '/',
    user = null,
    favouriteIds = [],
    toggleFavourite = vi.fn(),
    login = vi.fn(),
    register = vi.fn(),
  } = {}
) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <AuthContext.Provider
          value={{
            user,
            loading: false,
            isAuthenticated: Boolean(user),
            login,
            register,
            logout: vi.fn(),
            syncProfile: vi.fn(),
            updateLocalUser: vi.fn(),
            getDashboardPath: () =>
              user?.role === 'ADMIN'
                ? '/dashboard/admin'
                : user?.role === 'AGENT'
                  ? '/dashboard/agent'
                  : '/dashboard/user',
          }}
        >
          <FavouritesContext.Provider
            value={{
              favouriteIds,
              favourites: [],
              loading: false,
              isFavourite: (id) => favouriteIds.includes(id),
              toggleFavourite,
              loadFavourites: vi.fn(),
            }}
          >
            {ui}
          </FavouritesContext.Provider>
        </AuthContext.Provider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('EstateAura Frontend Marketplace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    propertyService.list.mockResolvedValue({
      properties: [
        {
          id: 101,
          title: 'Aurum Crest 4 BHK Sky Villa',
          property_type: 'Villa',
          listing_type: 'Buy',
          price: 45000000,
          city: 'Hyderabad',
          locality: 'Jubilee Hills',
          bedrooms: 4,
          bathrooms: 5,
          area_sqft: 4200,
          furnishing: 'Furnished',
          status: 'APPROVED',
          primary_image: '/uploads/properties/hero-villa.jpg',
        },
      ],
      pagination: { total: 1, page: 1, per_page: 9, pages: 1 },
    });
  });

  it('renders HomePage hero, search tabs, and navigation links', async () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    expect(screen.getByRole('heading', { name: /Find Your Dream Property/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rent' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Commercial' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('Aurum Crest 4 BHK Sky Villa').length).toBeGreaterThan(0);
    });
  });

  it('formats INR price and triggers favourite toggle for authenticated user', async () => {
    const toggleMock = vi.fn().mockResolvedValue(true);
    const prop = {
      id: 7,
      title: 'Beach Road Penthouse',
      property_type: 'Apartment',
      listing_type: 'Buy',
      price: 25000000,
      city: 'Visakhapatnam',
      locality: 'Beach Road',
      bedrooms: 3,
      bathrooms: 3,
      area_sqft: 2800,
      furnishing: 'Semi-Furnished',
      primary_image: '/uploads/properties/apt-exterior.jpg',
    };

    renderWithProviders(<PropertyCard property={prop} />, {
      user: { id: 1, full_name: 'Buyer', role: 'USER' },
      toggleFavourite: toggleMock,
    });

    expect(screen.getByText('₹2.50 Cr')).toBeInTheDocument();
    const favBtn = screen.getByRole('button', { name: /Add to favourites/i });
    fireEvent.click(favBtn);
    await waitFor(() => expect(toggleMock).toHaveBeenCalledWith(7));
  });

  it('renders RegisterPage with USER and AGENT roles only (no ADMIN option)', () => {
    renderWithProviders(<AppRoutes />, { route: '/register' });
    expect(screen.getByRole('button', { name: /Buyer \/ Owner/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Real Estate Agent/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Admin/i })).not.toBeInTheDocument();
  });

  it('supports ImageLightbox next and previous navigation', () => {
    const onNext = vi.fn();
    const onPrev = vi.fn();
    const onClose = vi.fn();
    render(
      <ImageLightbox
        images={[{ image_url: '/a.jpg' }, { image_url: '/b.jpg' }]}
        currentIndex={0}
        onNext={onNext}
        onPrev={onPrev}
        onClose={onClose}
      />
    );
    expect(screen.getByText('Image 1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next image' }));
    expect(onNext).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Previous image' }));
    expect(onPrev).toHaveBeenCalled();
  });

  it('submits LoginPage form and invokes auth context login', async () => {
    const loginMock = vi.fn().mockResolvedValue({
      user: { id: 2, full_name: 'Arjun', role: 'AGENT' },
    });
    renderWithProviders(<AppRoutes />, { route: '/login', login: loginMock });

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'arjun.agent@estateaura.in' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'Agent@123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() =>
      expect(loginMock).toHaveBeenCalledWith({
        email: 'arjun.agent@estateaura.in',
        password: 'Agent@123',
      })
    );
  });
});
