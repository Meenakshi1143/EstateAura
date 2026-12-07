import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppRoutes } from '../App';
import { AuthContext, AuthProvider } from '../context/AuthContext';
import { FavouritesContext } from '../context/FavouritesContext';
import { ToastProvider } from '../context/ToastContext';
import { propertyService } from '../services/propertyService';
import { authService } from '../services/authService';
import PropertyCard from '../components/PropertyCard';
import ImageLightbox from '../components/ImageLightbox';
import { adminService, contactService } from '../services/marketplaceService';
import LoginPage from '../pages/LoginPage';
import { useAuth } from '../hooks/useAuth';

vi.mock('../services/marketplaceService', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    adminService: { ...actual.adminService, getDashboard: vi.fn(), getUsers: vi.fn(), getProperties: vi.fn(),
      getEnquiries: vi.fn(), updateEnquiryStatus: vi.fn() },
    contactService: { ...actual.contactService, listAdmin: vi.fn() },
    notificationService: {
      list: vi.fn().mockResolvedValue({ notifications: [], unread_count: 0 }),
      unreadCount: vi.fn().mockResolvedValue({ unread_count: 0 }),
      markRead: vi.fn(),
      markAllRead: vi.fn(),
    },
  };
});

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
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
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

function fillRegistrationForm() {
  const textInputs = screen.getAllByRole('textbox');
  const passwordInputs = document.querySelectorAll('input[type="password"]');
  fireEvent.change(textInputs[0], { target: { value: 'New EstateAura User' } });
  fireEvent.change(textInputs[1], { target: { value: '+91 98765 43210' } });
  fireEvent.change(textInputs[2], { target: { value: 'new@example.com' } });
  fireEvent.change(passwordInputs[0], { target: { value: 'Password123' } });
  fireEvent.change(passwordInputs[1], { target: { value: 'Password123' } });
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
    expect(screen.getByRole('heading', { name: /Find Your Perfect Place to Call Home/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Buy' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Rent' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Sell' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Explore Properties' }).length).toBeGreaterThan(0);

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

  it('shows a Forgot Password link on Login', () => {
    renderWithProviders(<AppRoutes />, { route: '/login' });
    expect(screen.getByRole('link', { name: 'Forgot Password?' })).toHaveAttribute('href', '/forgot-password');
  });

  it('requires a valid email address on Forgot Password', () => {
    renderWithProviders(<AppRoutes />, { route: '/forgot-password' });
    const email = screen.getByLabelText('Email Address');
    expect(email).toHaveAttribute('type', 'email');
    expect(email).toBeRequired();
  });

  it('submits a valid email and displays the generic forgot-password response', async () => {
    authService.forgotPassword.mockResolvedValue({
      message: 'If an account exists for that email, password reset instructions will be sent.',
    });
    renderWithProviders(<AppRoutes />, { route: '/forgot-password' });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'member@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Reset Link' }));

    expect(await screen.findByRole('status')).toHaveTextContent('If an account exists');
    expect(authService.forgotPassword).toHaveBeenCalledWith('member@example.com');
  });

  it('shows the safe service-unavailable message on forgot-password errors', async () => {
    authService.forgotPassword.mockRejectedValue({
      response: { status: 503, data: { message: 'Password reset email is temporarily unavailable.' } },
    });
    renderWithProviders(<AppRoutes />, { route: '/forgot-password' });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'member@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Reset Link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('temporarily unavailable');
  });

  it('checks password confirmation and completes reset back to Login', async () => {
    authService.resetPassword.mockResolvedValue({ message: 'Password reset successful.' });
    renderWithProviders(<AppRoutes />, { route: '/reset-password#token=valid-opaque-reset-token-1234567890' });

    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'NewPassword456' } });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'NewPassword456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set New Password' }));

    expect(await screen.findByRole('heading', { name: 'Sign In to EstateAura' })).toBeInTheDocument();
    expect(authService.resetPassword).toHaveBeenCalledWith({
      token: 'valid-opaque-reset-token-1234567890',
      password: 'NewPassword456',
      confirm_password: 'NewPassword456',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Password reset successful');
  });

  it('does not submit a reset when the password confirmation differs', async () => {
    renderWithProviders(<AppRoutes />, { route: '/reset-password#token=valid-opaque-reset-token-1234567890' });
    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'NewPassword456' } });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'DifferentPassword789' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set New Password' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match.');
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('shows a backend invalid-link error on Reset Password', async () => {
    authService.resetPassword.mockRejectedValue({
      response: { status: 400, data: { message: 'This password reset link is invalid or has expired.' } },
    });
    renderWithProviders(<AppRoutes />, { route: '/reset-password#token=valid-opaque-reset-token-1234567890' });
    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'NewPassword456' } });
    fireEvent.change(screen.getByLabelText('Confirm New Password'), { target: { value: 'NewPassword456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set New Password' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('invalid or has expired');
  });

  it('shows an invalid-link state when Reset Password has no token', () => {
    renderWithProviders(<AppRoutes />, { route: '/reset-password' });
    expect(screen.getByText('This reset link is incomplete or expired. Request a new link.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Set New Password' })).toBeDisabled();
  });

  it('registers without signing in and sends the user to Login with a success message', async () => {
    const registerMock = vi.fn().mockResolvedValue({
      user: { id: 3, full_name: 'New Buyer', role: 'USER' },
      access_token: 'registration-access-token',
      refresh_token: 'registration-refresh-token',
    });
    renderWithProviders(<AppRoutes />, { route: '/register', register: registerMock });

    fillRegistrationForm();
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Registration successful! Please log in to continue.'
    );
    expect(screen.getByRole('heading', { name: 'Sign In to EstateAura' })).toBeInTheDocument();
    expect(registerMock).toHaveBeenCalledWith(expect.objectContaining({ email: 'new@example.com' }));
    expect(screen.queryByRole('heading', { name: /Welcome, New Buyer/i })).not.toBeInTheDocument();
  });

  it('keeps showing the backend registration error when registration fails', async () => {
    const registerMock = vi.fn().mockRejectedValue({
      response: { data: { message: 'An account with this email already exists.' } },
    });
    renderWithProviders(<AppRoutes />, { route: '/register', register: registerMock });

    fillRegistrationForm();
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists.'
    );
    expect(screen.getByRole('heading', { name: 'Create Your Account' })).toBeInTheDocument();
  });

  it('does not persist registration tokens or authenticate the new account', async () => {
    authService.register.mockResolvedValue({
      user: { id: 4, full_name: 'New Agent', role: 'AGENT' },
      access_token: 'registration-access-token',
      refresh_token: 'registration-refresh-token',
    });
    const storedValues = new Map();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key) => storedValues.get(key) ?? null,
        setItem: (key, value) => storedValues.set(key, value),
        removeItem: (key) => storedValues.delete(key),
        clear: () => storedValues.clear(),
      },
    });

    function AuthRegistrationProbe() {
      const { register, isAuthenticated } = useAuth();
      return (
        <>
          <button onClick={() => register({ email: 'agent@example.com' })}>Register through context</button>
          <span>{isAuthenticated ? 'authenticated' : 'not authenticated'}</span>
        </>
      );
    }

    render(
      <AuthProvider>
        <AuthRegistrationProbe />
      </AuthProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Register through context' }));

    await waitFor(() => expect(authService.register).toHaveBeenCalled());
    expect(globalThis.localStorage.getItem('ea_access_token')).toBeNull();
    expect(globalThis.localStorage.getItem('ea_refresh_token')).toBeNull();
    expect(globalThis.localStorage.getItem('ea_user')).toBeNull();
    expect(screen.getByText('not authenticated')).toBeInTheDocument();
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

  it('keeps the role-based login redirect working', async () => {
    const loginMock = vi.fn().mockResolvedValue({
      user: { id: 5, full_name: 'Agent Aurora', role: 'AGENT' },
    });
    render(
      <MemoryRouter initialEntries={['/login']}>
        <ToastProvider>
          <AuthContext.Provider value={{ login: loginMock }}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/dashboard/user" element={<h1>Shared dashboard destination</h1>} />
            </Routes>
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'agent@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'Password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByRole('heading', { name: 'Shared dashboard destination' })).toBeInTheDocument();
  });

  it('shows admin property enquiries and their current status', async () => {
    adminService.getEnquiries.mockResolvedValue({
      enquiries: [{ id: 1, property_title: 'Harbor View Villa', property_city: 'Goa', status: 'NEW',
        name: 'Buyer One', email: 'buyer@example.com', phone: '1234567890',
        message: 'Please arrange a viewing.', created_at: '2026-10-02T10:00:00' }],
      pagination: { total: 1, page: 1, per_page: 10, pages: 1 },
    });
    renderWithProviders(<AppRoutes />, { route: '/dashboard/admin/enquiries',
      user: { id: 1, full_name: 'Admin', role: 'ADMIN', email: 'admin@example.com' } });
    expect(await screen.findByRole('heading', { name: 'Property Enquiries' })).toBeInTheDocument();
    expect(await screen.findByText('Harbor View Villa')).toBeInTheDocument();
    expect(screen.getByLabelText('Status for enquiry 1')).toHaveValue('NEW');
    expect(adminService.getEnquiries).toHaveBeenCalledWith(expect.objectContaining({ page: 1, per_page: 10 }));
  });

  it('shows admin contact messages', async () => {
    contactService.listAdmin.mockResolvedValue({
      messages: [{ id: 5, name: 'Visitor', email: 'visitor@example.com', phone: '1234567890',
        subject: 'Question about a listing', message: 'Is this home still available?',
        created_at: '2026-10-02T10:00:00' }],
      pagination: { total: 1, page: 1, per_page: 10, pages: 1 },
    });
    renderWithProviders(<AppRoutes />, { route: '/dashboard/admin/contact-messages',
      user: { id: 1, full_name: 'Admin', role: 'ADMIN', email: 'admin@example.com' } });
    expect(await screen.findByRole('heading', { name: 'Contact Messages' })).toBeInTheDocument();
    expect(await screen.findByText('Question about a listing')).toBeInTheDocument();
    expect(screen.getByText('Is this home still available?')).toBeInTheDocument();
  });

  it('links the admin console to both message management pages', async () => {
    adminService.getDashboard.mockResolvedValue({ stats: {}, recent_enquiries: [] });
    adminService.getUsers.mockResolvedValue({ users: [] });
    adminService.getProperties.mockResolvedValue({ properties: [] });
    renderWithProviders(<AppRoutes />, { route: '/dashboard/admin',
      user: { id: 1, full_name: 'Admin', role: 'ADMIN', email: 'admin@example.com' } });
    expect(await screen.findByRole('link', { name: 'Manage all enquiries' })).toHaveAttribute('href', '/dashboard/admin/enquiries');
    expect(screen.getByRole('link', { name: 'Contact messages' })).toHaveAttribute('href', '/dashboard/admin/contact-messages');
  });
});
