import { useState } from 'react';
import { Save, Shield, User } from 'lucide-react';
import { useAuth, useToast } from '../hooks/useAuth';
import { authService } from '../services/authService';

export default function ProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    company_name: user?.company_name || '',
    bio: user?.bio || '',
    password: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      const data = await authService.updateProfile(payload);
      updateLocalUser(data.user);
      setForm((prev) => ({ ...prev, password: '' }));
      showToast('Profile updated successfully.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ea-section-cream py-5 min-vh-100">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="ea-surface p-4 p-md-5">
              <div className="d-flex align-items-center justify-content-between mb-4 pb-3 border-bottom">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="rounded-circle bg-dark text-gold d-flex align-items-center justify-content-center"
                    style={{ width: '56px', height: '56px' }}
                  >
                    <User size={26} />
                  </div>
                  <div>
                    <h2 className="fw-bold mb-0">{user?.full_name}</h2>
                    <small className="text-muted-luxury">{user?.email}</small>
                  </div>
                </div>
                <span className="ea-badge-listing d-inline-flex align-items-center gap-1">
                  <Shield size={13} />
                  {user?.role}
                </span>
              </div>

              <form onSubmit={handleSubmit} className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
                {user?.role === 'AGENT' && (
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Agency / Brokerage</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.company_name}
                      onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                    />
                  </div>
                )}
                <div className="col-12">
                  <label className="form-label small fw-semibold">Bio / Advisory Focus</label>
                  <textarea
                    rows="3"
                    className="form-control"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">
                    New Password (leave blank to keep current)
                  </label>
                  <input
                    type="password"
                    className="form-control"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
                <div className="col-12 text-end mt-3">
                  <button
                    type="submit"
                    className="btn btn-gold d-inline-flex align-items-center gap-2"
                    disabled={saving}
                  >
                    <Save size={16} />
                    <span>{saving ? 'Saving...' : 'Save Account Settings'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
