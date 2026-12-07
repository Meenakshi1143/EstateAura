import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Send } from 'lucide-react';
import { authService } from '../services/authService';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const response = await authService.forgotPassword(email.trim());
      setMessage(response.message || 'If an account exists for that email, password reset instructions will be sent.');
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset is temporarily unavailable. Please try again later.');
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
                <span className="ea-eyebrow">Account recovery</span>
                <h1 className="ea-section-title mb-1">Forgot Password?</h1>
                <p className="small text-muted-luxury mb-0">Enter your account email and we’ll send a reset link if an account matches.</p>
              </div>

              {message && <div className="alert alert-success small" role="status">{message}</div>}
              {error && <div className="alert alert-danger small" role="alert">{error}</div>}

              <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold" htmlFor="forgot-email">Email Address</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white"><Mail size={16} className="text-gold" /></span>
                    <input
                      id="forgot-email"
                      name="email"
                      type="email"
                      className="form-control"
                      placeholder="you@example.com"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-gold py-2 d-inline-flex align-items-center justify-content-center gap-2" disabled={loading}>
                  <Send size={16} /><span>{loading ? 'Sending…' : 'Send Reset Link'}</span>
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
