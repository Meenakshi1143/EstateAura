import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, User, UserPlus } from 'lucide-react';
import { useAuth, useToast } from '../hooks/useAuth';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'USER',
    city: 'Hyderabad',
    company_name: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        role: form.role,
        city: form.city,
        company_name: form.role === 'AGENT' ? form.company_name : '',
        password: form.password,
      };
      const data = await register(payload);
      showToast('Account created successfully!');
      navigate(data.user.role === 'AGENT' ? '/dashboard/agent' : '/dashboard/user', {
        replace: true,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ea-section-cream py-5 min-vh-100 d-flex align-items-center">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-9 col-lg-6">
            <div className="ea-surface p-4 p-md-5">
              <div className="text-center mb-4">
                <span className="ea-eyebrow">Join EstateAura</span>
                <h1 className="ea-section-title mb-1">Create Your Account</h1>
                <p className="small text-muted-luxury">
                  Register as a Buyer / Property Owner or Real Estate Agent
                </p>
              </div>

              {error && (
                <div className="alert alert-danger small" role="alert">
                  {error}
                </div>
              )}

              {/* Role Selector (USER or AGENT only) */}
              <div className="row g-2 mb-4">
                <div className="col-6">
                  <button
                    type="button"
                    className={`w-100 p-3 rounded border text-start transition ${
                      form.role === 'USER'
                        ? 'border-warning bg-warning bg-opacity-10'
                        : 'border-light-subtle bg-white'
                    }`}
                    onClick={() => setForm({ ...form, role: 'USER' })}
                  >
                    <User size={18} className="text-gold mb-1" />
                    <div className="fw-bold small">Buyer / Owner</div>
                    <small className="text-muted-luxury" style={{ fontSize: '0.75rem' }}>
                      Browse, save &amp; list own properties
                    </small>
                  </button>
                </div>
                <div className="col-6">
                  <button
                    type="button"
                    className={`w-100 p-3 rounded border text-start transition ${
                      form.role === 'AGENT'
                        ? 'border-warning bg-warning bg-opacity-10'
                        : 'border-light-subtle bg-white'
                    }`}
                    onClick={() => setForm({ ...form, role: 'AGENT' })}
                  >
                    <Briefcase size={18} className="text-gold mb-1" />
                    <div className="fw-bold small">Real Estate Agent</div>
                    <small className="text-muted-luxury" style={{ fontSize: '0.75rem' }}>
                      Manage portfolio &amp; client leads
                    </small>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Phone Number *</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">City</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                  />
                </div>

                {form.role === 'AGENT' && (
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Agency / Brokerage Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g., Aura Luxury Estates"
                      value={form.company_name}
                      onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                    />
                  </div>
                )}

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Minimum 6 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Confirm Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    value={form.confirm_password}
                    onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                    required
                  />
                </div>

                <div className="col-12 mt-3">
                  <button
                    type="submit"
                    className="btn btn-gold w-100 py-2 d-inline-flex align-items-center justify-content-center gap-2"
                    disabled={loading}
                  >
                    <UserPlus size={17} />
                    <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                  </button>
                </div>
              </form>

              <div className="text-center mt-4 pt-3 border-top small">
                <span className="text-muted-luxury">Already have an account? </span>
                <Link to="/login" className="fw-bold text-dark text-decoration-underline">
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
