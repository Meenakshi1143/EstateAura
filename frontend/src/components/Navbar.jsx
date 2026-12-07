import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Menu, PlusCircle, User, X } from 'lucide-react';
import { useAuth, useFavourites } from '../hooks/useAuth';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const { user, isAuthenticated, logout, getDashboardPath } = useAuth();
  const { favouriteIds } = useFavourites();
  const navigate = useNavigate();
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
        <Link className="navbar-brand ea-brand-mark" to="/" onClick={closeMenu}>
          <span className="ea-brand-monogram">E</span>
          <span>
            <strong className="d-block lh-1" style={{ fontFamily: 'var(--ea-font-display)', fontSize: '1.4rem', letterSpacing: '0.03em' }}>
              Estate<span className="text-gold">Aura</span>
            </strong>
            <small className="text-gold" style={{ fontSize: '0.62rem', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
              Luxury Realty
            </small>
          </span>
        </Link>

        <button
          className="navbar-toggler border-0 text-white ea-navbar-toggler"
          type="button"
          aria-label="Toggle navigation"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <div className={`collapse navbar-collapse ${mobileOpen ? 'show mt-3 mt-lg-0' : ''}`}>
          <ul className="navbar-nav mx-auto mb-2 mb-lg-0 align-items-lg-center gap-lg-1">
            <li className="nav-item">
              <NavLink end className="nav-link ea-nav-link" to="/" onClick={closeMenu}>
                Home
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link ea-nav-link" to="/properties?listing_type=Buy" onClick={closeMenu}>
                Buy
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link ea-nav-link" to="/properties?listing_type=Rent" onClick={closeMenu}>
                Rent
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link ea-nav-link" to="/properties?property_type=Commercial" onClick={closeMenu}>
                Commercial
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link ea-nav-link" to="/post-property" onClick={closeMenu}>
                Post Property
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link ea-nav-link" to="/about" onClick={closeMenu}>
                About
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link ea-nav-link" to="/contact" onClick={closeMenu}>
                Contact
              </NavLink>
            </li>
          </ul>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <ThemeToggle />
            {isAuthenticated ? (
              <>
                <Link
                  to="/post-property"
                  className="btn btn-gold btn-sm d-inline-flex align-items-center gap-1"
                  onClick={closeMenu}
                >
                  <PlusCircle size={15} />
                  Post Property
                </Link>
                <Link
                  to={getDashboardPath()}
                  className="btn btn-outline-gold btn-sm d-inline-flex align-items-center gap-1"
                  onClick={closeMenu}
                >
                  <LayoutDashboard size={15} />
                  Dashboard
                  {favouriteIds.length > 0 && (
                    <span className="badge bg-warning text-dark ms-1">
                      <Heart size={10} className="me-1" />
                      {favouriteIds.length}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  className="btn btn-sm text-white border border-secondary ea-nav-profile d-inline-flex align-items-center gap-1"
                  onClick={closeMenu}
                >
                  <User size={15} className="text-gold" />
                  <span className="d-none d-xl-inline">{user?.full_name?.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-sm btn-outline-light ea-nav-logout d-inline-flex align-items-center gap-1"
                  title="Logout"
                >
                  <LogOut size={15} />
                  <span className="d-lg-none d-xl-inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-gold btn-sm px-3" onClick={closeMenu}>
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
