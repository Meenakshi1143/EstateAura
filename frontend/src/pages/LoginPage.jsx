import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, LogIn, Mail } from 'lucide-react';
import { useAuth, useToast } from '../hooks/useAuth';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(form);
      showToast(`Welcome back, ${data.user.full_name}!`);
      const redirectTo = location.state?.from?.pathname;
      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else if (data.user.role === 'ADMIN') {
        navigate('/dashboard/admin', { replace: true });
      } else if (data.user.role === 'AGENT') {
        navigate('/dashboard/agent', { replace: true });
      } else {
        navigate('/dashboard/user', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ea-section-cream py-5 min-vh-100 d-flex align-items-center">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-7 col-lg-5">
            <div className="ea-surface p-4 p-md-5">
              <div className="text-center mb-4">
                <span className="ea-eyebrow">Member Access</span>
                <h1 className="ea-section-title mb-1">Sign In to EstateAura</h1>
                <p className="small text-muted-luxury">
                  Manage your properties, saved favourites, and enquiries
                </p>
              </div>

              {location.state?.registrationSuccess && (
                <div className="alert alert-success small" role="status">
                  {location.state.registrationSuccess}
                </div>
              )}

              {location.state?.passwordResetSuccess && (
                <div className="alert alert-success small" role="status">
                  {location.state.passwordResetSuccess}
                </div>
              )}

              {error && (
                <div className="alert alert-danger small" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold">Email Address</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white">
                      <Mail size={16} className="text-gold" />
                    </span>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-semibold">Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white">
                      <Lock size={16} className="text-gold" />
                    </span>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Enter your password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                    />
                  </div>
                  <div className="text-end mt-2">
                    <Link to="/forgot-password" className="small fw-semibold text-dark text-decoration-underline">
                      Forgot Password?
                    </Link>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-gold py-2 d-inline-flex align-items-center justify-content-center gap-2 mt-2"
                  disabled={loading}
                >
                  <LogIn size={17} />
                  <span>{loading ? 'Signing In...' : 'Sign In'}</span>
                </button>
              </form>

              <div className="text-center mt-4 pt-3 border-top small">
                <span className="text-muted-luxury">New to EstateAura? </span>
                <Link to="/register" className="fw-bold text-dark text-decoration-underline">
                  Create an Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
