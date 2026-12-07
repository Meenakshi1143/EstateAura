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
import ConfirmDialog from '../components/ConfirmDialog';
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
  const [activeTab, setActiveTab] = useState('pending');
  const [pending, setPending] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, usersRes, propsRes, pendingRes] = await Promise.all([
        adminService.getDashboard(),
        adminService.getUsers(),
        adminService.getProperties({ status: statusFilter }),
        adminService.getPendingProperties(),
      ]);
      setPending(pendingRes.properties || []);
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

  const runAction = async (action, reason) => {
    const { kind, item } = action;
    setDialog(null);
    try {
      if (kind === 'approve') {
        await adminService.approveProperty(item.id);
        showToast('Property approved. It is now visible to everyone and the owner was notified.');
      } else if (kind === 'reject') {
        await adminService.rejectProperty(item.id, reason);
        showToast('Property rejected. The owner was notified with your reason.', 'warning');
      } else if (kind === 'delete-property') {
        await propertyService.remove(item.id);
        showToast('Property deleted.');
      } else if (kind === 'delete-user') {
        await adminService.deleteUser(item.id);
        showToast('User removed.');
      } else if (kind === 'remove-samples') {
        const res = await adminService.removeSampleListings();
        showToast(res.message);
      }
      loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'That action failed. Please try again.', 'error');
    }
  };

  const DIALOGS = {
    approve: (item) => ({
      title: 'Approve this listing?',
      message: `"${item.title}" will become visible to every user, and the owner will be notified.`,
      confirmLabel: 'Approve',
    }),
    reject: (item) => ({
      title: 'Reject this listing?',
      message: `"${item.title}" stays hidden. The owner sees your reason and can fix and resubmit it.`,
      confirmLabel: 'Reject',
      tone: 'danger',
      withReason: true,
      reasonLabel: 'Reason shown to the owner',
      reasonPlaceholder: 'e.g. Photos are blurry, or the price looks wrong.',
    }),
    'delete-property': (item) => ({
      title: 'Delete this listing permanently?',
      message: `"${item.title}" and its photos will be deleted. This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    }),
    'delete-user': (item) => ({
      title: 'Delete this user?',
      message: `${item.full_name} (${item.email}) and all of their listings will be deleted. This cannot be undone.`,
      confirmLabel: 'Delete user',
      tone: 'danger',
    }),
    'remove-samples': () => ({
      title: 'Remove all sample listings?',
      message: 'Only listings marked "Sample listing" are deleted. Real listings are not affected.',
      confirmLabel: 'Remove samples',
      tone: 'danger',
    }),
  };

  const ask = (kind, item = {}) => setDialog({ kind, item });
  const handleApprove = (prop) => ask('approve', prop);
  const handleReject = (prop) => ask('reject', prop);
  const handleDeleteProperty = (prop) => ask('delete-property', prop);
  const handleDeleteUser = (u) => ask('delete-user', u);

  const handleSamples = async (action) => {
    if (action === 'remove') {
      ask('remove-samples');
      return;
    }
    try {
      const res = await adminService.loadSampleListings();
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
            className={`btn btn-sm ${activeTab === 'pending' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('pending')}
          >
            Pending Review ({pending.length})
          </button>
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
            {activeTab === 'pending' && (
              pending.length === 0 ? (
                <div className="ea-surface p-5 text-center text-muted-luxury">
                  Nothing is waiting for review. New listings from users appear here.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {pending.map((prop) => (
                    <div className="ea-surface p-3" key={prop.id}>
                      <div className="row g-3">
                        <div className="col-md-4">
                          <div className="d-flex gap-2 overflow-auto">
                            {(prop.images?.length ? prop.images : [{ image_url: prop.primary_image }]).slice(0, 4).map((img, i) => (
                              <img
                                key={img.id || i}
                                src={resolveImageUrl(img.image_url || img.file_path)}
                                alt={`${prop.title} photo ${i + 1}`}
                                className="rounded flex-shrink-0"
                                style={{ width: i === 0 ? '100%' : 72, height: i === 0 ? 150 : 54, objectFit: 'cover', display: i === 0 ? 'block' : 'inline-block' }}
                                onError={(e) => { e.currentTarget.src = '/placeholder-property.svg'; }}
                              />
                            ))}
                          </div>
                          <small className="text-muted-luxury">{prop.images?.length || 0} photo(s)</small>
                        </div>
                        <div className="col-md-5">
                          <div className="d-flex flex-wrap gap-2 mb-1">
                            <span className="ea-status-pill ea-status-pending">Pending</span>
                            <span className="ea-badge-type border">{prop.property_type}</span>
                            <span className="ea-badge-type border">{prop.listing_type === 'Rent' ? 'For Rent' : 'For Sale'}</span>
                          </div>
                          <h3 className="h6 fw-bold mb-1 ea-heading-inherit">{prop.title}</h3>
                          <div className="fw-bold text-navy">{formatINR(prop.price, prop.listing_type)}</div>
                          <div className="small text-muted-luxury mb-2">{prop.address}, {prop.locality}, {prop.city}</div>
                          <div className="ea-spec-row mb-2">
                            {prop.bedrooms > 0 && <span className="ea-spec">{prop.bedrooms} BHK</span>}
                            {prop.bathrooms > 0 && <span className="ea-spec">{prop.bathrooms} Bath</span>}
                            <span className="ea-spec">{prop.area_sqft} sq.ft</span>
                            {prop.furnishing && <span className="ea-spec">{prop.furnishing}</span>}
                            {prop.property_age && <span className="ea-spec">{prop.property_age}</span>}
                          </div>
                          <p className="small mb-0" style={{ maxHeight: 84, overflow: 'auto' }}>{prop.description}</p>
                        </div>
                        <div className="col-md-3 d-flex flex-column gap-2">
                          <div className="small">
                            <div className="fw-semibold">{prop.owner_name}</div>
                            <div className="text-muted-luxury">{prop.owner_phone}</div>
                            <div className="text-muted-luxury text-break">{prop.owner_email}</div>
                            <div className="text-muted-luxury">Submitted {formatDate(prop.created_at)}</div>
                          </div>
                          <button type="button" className="btn btn-gold btn-sm" onClick={() => handleApprove(prop)}>
                            <Check size={14} className="me-1" /> Approve
                          </button>
                          <button type="button" className="btn btn-outline-danger btn-sm rounded-pill" onClick={() => handleReject(prop)}>
                            <X size={14} className="me-1" /> Reject
                          </button>
                          <Link to={`/properties/${prop.id}`} className="btn btn-outline-dark-luxury btn-sm">Open full page</Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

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
                            {prop.status === 'REJECTED' && prop.rejection_reason && (
                              <div className="small text-danger mt-1" style={{ maxWidth: 220 }}>{prop.rejection_reason}</div>
                            )}
                          </td>
                          <td className="text-end">
                            <div className="d-inline-flex gap-1">
                              {(prop.status === 'PENDING' || prop.status === 'REJECTED') && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-success"
                                  title="Approve Property"
                                  onClick={() => handleApprove(prop)}
                                >
                                  <Check size={14} />
                                </button>
                              )}
                              {(prop.status === 'PENDING' || prop.status === 'APPROVED') && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-warning"
                                  title="Reject Property"
                                  onClick={() => handleReject(prop)}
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
                                onClick={() => handleDeleteProperty(prop)}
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
                              onClick={() => handleDeleteUser(u)}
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
      <ConfirmDialog
        open={Boolean(dialog)}
        {...(dialog ? DIALOGS[dialog.kind](dialog.item) : {})}
        onCancel={() => setDialog(null)}
        onConfirm={(reason) => runAction(dialog, reason)}
      />
    </div>
  );
}
