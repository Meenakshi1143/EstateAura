import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Mail,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth, useToast } from '../hooks/useAuth';
import { adminService } from '../services/marketplaceService';
import { propertyService } from '../services/propertyService';
import { formatDate, formatINR, resolveImageUrl, statusClass, statusLabel } from '../utils/formatters';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState({
    total_users: 0,
    total_agents: 0,
    total_properties: 0,
    pending_properties: 0,
    approved_properties: 0,
    total_enquiries: 0,
  });
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [activeTab, setActiveTab] = useState('properties');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, usersRes, propsRes] = await Promise.all([
        adminService.getDashboard(),
        adminService.getUsers(),
        adminService.getProperties({ status: statusFilter }),
      ]);
      setStats(dashRes.stats || {});
      setRecentEnquiries(dashRes.recent_enquiries || []);
      setUsers(usersRes.users || []);
      setProperties(propsRes.properties || []);
    } catch {
      showToast('Failed to load Admin dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleApprove = async (id) => {
    try {
      await adminService.approveProperty(id);
      showToast('Property approved and published publicly.');
      loadAdminData();
    } catch {
      showToast('Approval failed.', 'error');
    }
  };

  const handleReject = async (id) => {
    try {
      await adminService.rejectProperty(id);
      showToast('Property marked as REJECTED.', 'warning');
      loadAdminData();
    } catch {
      showToast('Rejection failed.', 'error');
    }
  };

  const handleDeleteProperty = async (id) => {
    if (!window.confirm('Delete this property permanently?')) return;
    try {
      await propertyService.remove(id);
      showToast('Property deleted.');
      loadAdminData();
    } catch {
      showToast('Could not delete property.', 'error');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user account and all their listings?')) return;
    try {
      await adminService.deleteUser(id);
      showToast('User removed.');
      loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not remove user.', 'error');
    }
  };

  const handleSamples = async (action) => {
    if (action === 'remove' && !window.confirm('Remove all sample listings? Real listings are not affected.')) return;
    try {
      const res = action === 'add' ? await adminService.loadSampleListings() : await adminService.removeSampleListings();
      showToast(res.message);
      loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update sample listings.', 'error');
    }
  };

  const regularUsers = users.filter((u) => u.role === 'USER');
  const agents = users.filter((u) => u.role === 'AGENT');

  return (
    <div className="ea-section-cream py-5 min-vh-100">
      <div className="container">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div>
            <span className="ea-eyebrow">Admin</span>
            <h1 className="ea-section-title mb-0">EstateAura Admin Dashboard</h1>
            <small className="text-muted-luxury">Signed in as {user?.email}</small>
          </div>
          <Link to="/post-property" className="btn btn-gold btn-sm">
            + Add Official Listing
          </Link>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-4">
          <Link className="btn btn-outline-dark-luxury btn-sm" to="/dashboard/admin/enquiries">Manage all enquiries</Link>
          <Link className="btn btn-outline-dark-luxury btn-sm" to="/dashboard/admin/contact-messages">Contact messages</Link>
          <button type="button" className="btn btn-outline-dark-luxury btn-sm" onClick={() => setStatusFilter('PENDING')}>
            Pending review ({stats.pending_properties ?? 0})
          </button>
        </div>

        <div className="ea-surface p-3 mb-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2">
          <div className="small">
            <strong className="text-navy">Sample listings</strong>
            <span className="text-muted-luxury"> · 24 demo properties across 6 cities, each marked &quot;Sample listing&quot;. Add them to fill the site, remove them when real listings arrive.</span>
          </div>
          <div className="d-flex gap-2 flex-shrink-0">
            <button type="button" className="btn btn-gold btn-sm" onClick={() => handleSamples('add')}>Add samples</button>
            <button type="button" className="btn btn-outline-dark-luxury btn-sm" onClick={() => handleSamples('remove')}>Remove samples</button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="row g-3 mb-4">
          {[
            { label: 'Total Users', value: stats.total_users, icon: Users },
            { label: 'Total Agents', value: stats.total_agents, icon: Users },
            { label: 'Total Properties', value: stats.total_properties, icon: Building2 },
            { label: 'Live Listings', value: stats.approved_properties, icon: CheckCircle2 },
            { label: 'Pending Review', value: stats.pending_properties, icon: Clock },
            { label: 'Rejected', value: stats.rejected_properties, icon: X },
            { label: 'Sold / Rented', value: (stats.sold_properties || 0) + (stats.rented_properties || 0), icon: Check },
            { label: 'Total Enquiries', value: stats.total_enquiries, icon: Mail },
            { label: 'New Enquiries', value: stats.new_enquiries, icon: Mail },
          ].map((item) => (
            <div className="col-6 col-md-4 col-lg-3" key={item.label}>
              <div className="ea-stat-card h-100">
                <item.icon size={18} className="text-gold mb-1" />
                <div className="small text-muted-luxury">{item.label}</div>
                <div className="fs-4 fw-bold">{item.value ?? 0}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="d-flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'properties' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('properties')}
          >
            Listings ({properties.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'users' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('users')}
          >
            Users ({regularUsers.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'agents' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('agents')}
          >
            Agents ({agents.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'enquiries' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('enquiries')}
          >
            Recent Enquiries ({recentEnquiries.length})
          </button>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-warning" role="status" />
          </div>
        ) : (
          <>
            {activeTab === 'properties' && (
              <div className="ea-surface p-4">
                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                  <h5 className="fw-bold mb-0">All Property Submissions</h5>
                  <select
                    className="form-select form-select-sm"
                    style={{ width: '180px' }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="PENDING">Pending Only</option>
                    <option value="APPROVED">Approved Only</option>
                    <option value="REJECTED">Rejected Only</option>
                    <option value="SOLD">Sold</option>
                    <option value="RENTED">Rented</option>
                  </select>
                </div>

                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr className="small text-uppercase text-muted-luxury">
                        <th>Property</th>
                        <th>Owner</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th className="text-end">Moderation &amp; Edit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {properties.map((prop) => (
                        <tr key={prop.id}>
                          <td>
                            <div className="d-flex align-items-center gap-3">
                              <img
                                src={resolveImageUrl(prop.primary_image)}
                                alt={prop.title}
                                className="rounded"
                                style={{ width: '60px', height: '44px', objectFit: 'cover' }}
                                onError={(e) => {
                                  e.currentTarget.src = '/placeholder-property.svg';
                                }}
                              />
                              <div>
                                <Link to={`/properties/${prop.id}`} className="fw-bold text-dark">
                                  {prop.title}
                                </Link>
                                <div className="small text-muted-luxury">
                                  {prop.city} &middot; {prop.property_type} ({prop.listing_type})
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="small">
                            <div>{prop.owner_name}</div>
                            <span className="text-muted-luxury">{prop.owner_role}</span>
                          </td>
                          <td className="fw-semibold">{formatINR(prop.price, prop.listing_type)}</td>
                          <td>
                            <span className={statusClass(prop.status)}>{statusLabel(prop.status)}</span>
                            {prop.is_sample && <span className="ea-badge-sample ms-1">Sample</span>}
                          </td>
                          <td className="text-end">
                            <div className="d-inline-flex gap-1">
                              {(prop.status === 'PENDING' || prop.status === 'REJECTED') && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-success"
                                  title="Approve Property"
                                  onClick={() => handleApprove(prop.id)}
                                >
                                  <Check size={14} />
                                </button>
                              )}
                              {(prop.status === 'PENDING' || prop.status === 'APPROVED') && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-warning"
                                  title="Reject Property"
                                  onClick={() => handleReject(prop.id)}
                                >
                                  <X size={14} />
                                </button>
                              )}
                              <Link
                                to={`/properties/${prop.id}/edit`}
                                className="btn btn-sm btn-outline-dark"
                                title="Edit Property"
                              >
                                <Edit3 size={14} />
                              </Link>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                title="Delete Property"
                                onClick={() => handleDeleteProperty(prop.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {(activeTab === 'users' || activeTab === 'agents') && (
              <div className="ea-surface p-4">
                <h5 className="fw-bold mb-3">
                  {activeTab === 'agents' ? 'Registered Real Estate Agents' : 'Registered Users'}
                </h5>
                <div className="table-responsive">
                  <table className="table align-middle mb-0">
                    <thead>
                      <tr className="small text-uppercase text-muted-luxury">
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>City / Agency</th>
                        <th>Joined</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeTab === 'agents' ? agents : regularUsers).map((u) => (
                        <tr key={u.id}>
                          <td className="fw-semibold">{u.full_name}</td>
                          <td className="small">{u.email}</td>
                          <td className="small">{u.phone}</td>
                          <td className="small">
                            {u.city || '—'} {u.company_name ? `(${u.company_name})` : ''}
                          </td>
                          <td className="small text-muted-luxury">{formatDate(u.created_at)}</td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDeleteUser(u.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'enquiries' && (
              <div className="ea-surface p-4">
                <h5 className="fw-bold mb-3">Latest Platform Enquiries</h5>
                {recentEnquiries.length === 0 ? (
                  <p className="text-muted-luxury mb-0">No enquiries recorded yet.</p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {recentEnquiries.map((enq) => (
                      <div className="border rounded p-3" key={enq.id}>
                        <div className="d-flex justify-content-between">
                          <strong>{enq.property_title}</strong>
                          <small className="text-muted-luxury">{formatDate(enq.created_at)}</small>
                        </div>
                        <small className="text-muted-luxury d-block mb-1">
                          {enq.name} ({enq.email}, {enq.phone})
                        </small>
                        <p className="small mb-0">{enq.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
