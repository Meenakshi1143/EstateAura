import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, LockKeyhole } from 'lucide-react';
import { authService } from '../services/authService';

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token') || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (location.hash) {
      // Keep the one-time credential out of the visible address bar and later navigation.
      navigate({ pathname: location.pathname, search: location.search }, { replace: true });
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('This reset link is incomplete or expired. Request a new link.');
      return;
    }
    if (password.length < 6 || password.length > 128) {
      setError('Your password must be between 6 and 128 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword({ token, password, confirm_password: confirmPassword });
      navigate('/login', {
        replace: true,
        state: { passwordResetSuccess: 'Password reset successful. Please log in with your new password.' },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'This reset link is invalid or has expired. Request a new link.');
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
                <span className="ea-eyebrow">Secure your account</span>
                <h1 className="ea-section-title mb-1">Reset Password</h1>
                <p className="small text-muted-luxury mb-0">Choose a new password for your EstateAura account.</p>
              </div>

              {!token && <div className="alert alert-warning small" role="alert">This reset link is incomplete or expired. Request a new link.</div>}
              {error && <div className="alert alert-danger small" role="alert">{error}</div>}

              <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold" htmlFor="new-password">New Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white"><LockKeyhole size={16} className="text-gold" /></span>
                    <input
                      id="new-password"
                      name="password"
                      type="password"
                      className="form-control"
                      autoComplete="new-password"
                      minLength={6}
                      maxLength={128}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      disabled={!token}
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold" htmlFor="confirm-password">Confirm New Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white"><KeyRound size={16} className="text-gold" /></span>
                    <input
                      id="confirm-password"
                      name="confirm_password"
                      type="password"
                      className="form-control"
                      autoComplete="new-password"
                      minLength={6}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                      disabled={!token}
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-gold py-2" disabled={loading || !token}>
                  {loading ? 'Updating Password…' : 'Set New Password'}
                </button>
              </form>

              <div className="text-center mt-4 pt-3 border-top small">
                <Link to="/login" className="fw-bold text-dark text-decoration-underline d-inline-flex align-items-center gap-1">
                  <ArrowLeft size={14} /> Back to Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
