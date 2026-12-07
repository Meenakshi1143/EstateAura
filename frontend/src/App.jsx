import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { FavouritesProvider } from './context/FavouritesContext';
import { ToastProvider } from './context/ToastContext';
import SEOHead from './components/SEOHead';

import HomePage from './pages/HomePage';
import PropertyListingPage from './pages/PropertyListingPage';
import PropertyDetailsPage from './pages/PropertyDetailsPage';
import PostPropertyPage from './pages/PostPropertyPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import UserDashboardPage from './pages/UserDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotificationsPage from './pages/NotificationsPage';
import AdminEnquiriesPage from './pages/AdminEnquiriesPage';
import AdminContactMessagesPage from './pages/AdminContactMessagesPage';

function NoIndexPage({ title, children }) {
  return (
    <>
      <SEOHead title={title} description="EstateAura account page." noIndex />
      {children}
    </>
  );
}

export function AppRoutes({ initialData = null } = {}) {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/properties" element={<PropertyListingPage />} />
        <Route path="/properties/:id" element={<PropertyDetailsPage initialData={initialData} />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<NoIndexPage title="Log In | EstateAura"><LoginPage /></NoIndexPage>} />
        <Route path="/register" element={<NoIndexPage title="Create an Account | EstateAura"><RegisterPage /></NoIndexPage>} />
        <Route path="/forgot-password" element={<NoIndexPage title="Forgot Password | EstateAura"><ForgotPasswordPage /></NoIndexPage>} />
        <Route path="/reset-password" element={<NoIndexPage title="Reset Password | EstateAura"><ResetPasswordPage /></NoIndexPage>} />

        <Route
          path="/post-property"
          element={
            <NoIndexPage title="Post a Property | EstateAura">
              <ProtectedRoute allowedRoles={['USER', 'AGENT', 'ADMIN']}>
                <PostPropertyPage />
              </ProtectedRoute>
            </NoIndexPage>
          }
        />
        <Route
          path="/properties/:id/edit"
          element={
            <NoIndexPage title="Edit Property | EstateAura">
              <ProtectedRoute allowedRoles={['USER', 'AGENT', 'ADMIN']}>
                <PostPropertyPage />
              </ProtectedRoute>
            </NoIndexPage>
          }
        />
        <Route
          path="/profile"
          element={
            <NoIndexPage title="Profile | EstateAura">
              <ProtectedRoute allowedRoles={['USER', 'AGENT', 'ADMIN']}>
                <ProfilePage />
              </ProtectedRoute>
            </NoIndexPage>
          }
        />
        <Route
          path="/notifications"
          element={
            <NoIndexPage title="Notifications | EstateAura">
              <ProtectedRoute allowedRoles={['USER', 'AGENT', 'ADMIN']}>
                <NotificationsPage />
              </ProtectedRoute>
            </NoIndexPage>
          }
        />
        <Route
          path="/dashboard/user"
          element={
            <NoIndexPage title="My Dashboard | EstateAura">
              <ProtectedRoute allowedRoles={['USER', 'AGENT', 'ADMIN']}>
                <UserDashboardPage />
              </ProtectedRoute>
            </NoIndexPage>
          }
        />
        <Route
          path="/dashboard/agent"
          element={
            <NoIndexPage title="My Dashboard | EstateAura">
              <ProtectedRoute allowedRoles={['USER', 'AGENT', 'ADMIN']}>
                <UserDashboardPage />
              </ProtectedRoute>
            </NoIndexPage>
          }
        />
        <Route
          path="/dashboard/admin"
          element={
            <NoIndexPage title="Admin Dashboard | EstateAura">
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            </NoIndexPage>
          }
        />
        <Route path="/dashboard/admin/enquiries" element={<NoIndexPage title="Admin Enquiries | EstateAura"><ProtectedRoute allowedRoles={['ADMIN']}><AdminEnquiriesPage /></ProtectedRoute></NoIndexPage>} />
        <Route path="/dashboard/admin/contact-messages" element={<NoIndexPage title="Admin Contact Messages | EstateAura"><ProtectedRoute allowedRoles={['ADMIN']}><AdminContactMessagesPage /></ProtectedRoute></NoIndexPage>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
}

export function ApplicationProviders({ children, deferAuthStorage = false }) {
  return (
    <ToastProvider>
      <AuthProvider deferInitialStorage={deferAuthStorage}>
        <FavouritesProvider>{children}</FavouritesProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default function App({ initialData = null, deferAuthStorage = false }) {
  return (
    <BrowserRouter>
      <ApplicationProviders deferAuthStorage={deferAuthStorage}>
        <AppRoutes initialData={initialData} />
      </ApplicationProviders>
    </BrowserRouter>
  );
}
