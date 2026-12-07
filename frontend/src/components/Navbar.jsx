import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Menu, PlusCircle, User, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import NotificationBell from './NotificationBell';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/properties', label: 'Explore Properties' },
  { to: '/properties?listing_type=Buy', label: 'Buy' },
  { to: '/properties?listing_type=Rent', label: 'Rent' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

// Buy and Rent share the /properties page, so compare the listing type too.
function isLinkActive(link, location) {
  const [path, query] = link.to.split('?');
  if (location.pathname !== path) return false;
  const wanted = new URLSearchParams(query || '').get('listing_type') || '';
  return (new URLSearchParams(location.search).get('listing_type') || '') === wanted;
}

export default function Navbar() {
  const { user, isAuthenticated, logout, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMobileOpen(false);

  return (
    <nav className="navbar navbar-expand-lg ea-navbar sticky-top">
      <div className="container">
        <Link className="navbar-brand ea-brand-mark" to="/" onClick={closeMenu} aria-label="EstateAura home">
          <span className="ea-brand-monogram">E</span>
          <span className="ea-brand-name">
            Estate<span className="text-gold">Aura</span>
          </span>
        </Link>

        <button
          className="navbar-toggler border-0 ea-navbar-toggler"
          type="button"
          aria-label="Toggle navigation"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className={`collapse navbar-collapse ${mobileOpen ? 'show mt-3 mt-lg-0' : ''}`}>
          <ul className="navbar-nav mx-auto mb-2 mb-lg-0 align-items-lg-center gap-lg-1">
            {LINKS.map((link) => (
              <li className="nav-item" key={link.label}>
                <Link
                  className={`nav-link ea-nav-link ${isLinkActive(link, location) ? 'active' : ''}`}
                  aria-current={isLinkActive(link, location) ? 'page' : undefined}
                  to={link.to}
                  onClick={closeMenu}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/post-property"
                  className="btn btn-gold btn-sm d-inline-flex align-items-center gap-1"
                  onClick={closeMenu}
                >
                  <PlusCircle size={15} />
                  Add Property
                </Link>
                <Link
                  to={getDashboardPath()}
                  className="btn btn-outline-dark-luxury btn-sm d-inline-flex align-items-center gap-1"
                  onClick={closeMenu}
                >
                  <LayoutDashboard size={15} />
                  Dashboard
                </Link>
                <NotificationBell onClick={closeMenu} />
                <Link
                  to="/profile"
                  className="btn btn-sm ea-nav-profile d-inline-flex align-items-center gap-1"
                  onClick={closeMenu}
                  title="Profile"
                >
                  <User size={15} className="text-gold" />
                  <span>{user?.full_name?.split(' ')[0] || 'Profile'}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-sm ea-nav-logout d-inline-flex align-items-center gap-1"
                  title="Logout"
                >
                  <LogOut size={15} />
                  <span className="d-lg-none d-xl-inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-dark-luxury btn-sm px-3" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-gold btn-sm px-3" onClick={closeMenu}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
