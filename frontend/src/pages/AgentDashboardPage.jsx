import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CheckCircle,
  Clock,
  Edit3,
  Mail,
  PlusCircle,
  Settings,
  Trash2,
} from 'lucide-react';
import { useAuth, useToast } from '../hooks/useAuth';
import { enquiryService } from '../services/marketplaceService';
import { propertyService } from '../services/propertyService';
import { formatDate, formatINR, resolveImageUrl } from '../utils/formatters';

export default function AgentDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [listings, setListings] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [tab, setTab] = useState('listings');
  const [loading, setLoading] = useState(true);

  const loadAgentData = useCallback(async () => {
    setLoading(true);
    try {
      const [propsRes, enqRes] = await Promise.all([
        propertyService.getMyListings(),
        enquiryService.getReceivedEnquiries(),
      ]);
      setListings(propsRes.properties || []);
      setReceivedEnquiries(enqRes.enquiries || []);
    } catch {
      showToast('Failed to load agent dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAgentData();
  }, [loadAgentData]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    try {
      await propertyService.remove(id);
      setListings((prev) => prev.filter((item) => item.id !== id));
      showToast('Listing removed.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to delete listing.', 'error');
    }
  };

  const approvedCount = listings.filter((l) => l.status === 'APPROVED').length;
  const pendingCount = listings.filter((l) => l.status === 'PENDING').length;

  return (
    <div className="ea-section-cream py-5 min-vh-100">
      <div className="container">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div>
            <span className="ea-eyebrow">Agent Advisory Studio</span>
            <h1 className="ea-section-title mb-0">{user?.full_name}</h1>
            <small className="text-muted-luxury d-inline-flex align-items-center gap-1">
              <Briefcase size={14} className="text-gold" />
              {user?.company_name || 'Independent Luxury Advisor'} &middot; {user?.phone}
            </small>
          </div>
          <div className="d-flex gap-2">
            <Link to="/profile" className="btn btn-outline-dark-luxury btn-sm d-inline-flex align-items-center gap-1">
              <Settings size={15} />
              Manage Profile
            </Link>
            <Link to="/post-property" className="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
              <PlusCircle size={15} />
              Add Property
            </Link>
          </div>
        </div>

        {/* Listing Statistics */}
        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-lg-3">
            <div className="ea-stat-card">
              <Building2 size={20} className="text-gold mb-1" />
              <div className="small text-muted-luxury">Total Listings</div>
              <div className="fs-3 fw-bold">{listings.length}</div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="ea-stat-card">
              <CheckCircle size={20} className="text-success mb-1" />
              <div className="small text-muted-luxury">Approved Live</div>
              <div className="fs-3 fw-bold">{approvedCount}</div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="ea-stat-card">
              <Clock size={20} className="text-warning mb-1" />
              <div className="small text-muted-luxury">Pending Review</div>
              <div className="fs-3 fw-bold">{pendingCount}</div>
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div className="ea-stat-card">
              <Mail size={20} className="text-gold mb-1" />
              <div className="small text-muted-luxury">Client Enquiries</div>
              <div className="fs-3 fw-bold">{receivedEnquiries.length}</div>
            </div>
          </div>
        </div>

        <div className="d-flex gap-2 mb-4">
          <button
            type="button"
            className={`btn btn-sm ${tab === 'listings' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setTab('listings')}
          >
            My Listings ({listings.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'enquiries' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setTab('enquiries')}
          >
            Received Enquiries ({receivedEnquiries.length})
          </button>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-warning" role="status" />
          </div>
        ) : tab === 'listings' ? (
          <div className="ea-surface p-4">
            {listings.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-muted-luxury mb-3">No property listings yet.</p>
                <Link to="/post-property" className="btn btn-gold btn-sm">
                  Add First Listing
                </Link>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr className="small text-uppercase text-muted-luxury">
                      <th>Listing</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listings.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <img
                              src={resolveImageUrl(item.primary_image)}
                              alt={item.title}
                              className="rounded"
                              style={{ width: '64px', height: '48px', objectFit: 'cover' }}
                              onError={(e) => {
                                e.currentTarget.src = '/placeholder-property.svg';
                              }}
                            />
                            <div>
                              <Link to={`/properties/${item.id}`} className="fw-bold text-dark">
                                {item.title}
                              </Link>
                              <div className="small text-muted-luxury">
                                {item.locality}, {item.city}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="small">
                          {item.listing_type} &middot; {item.property_type}
                        </td>
                        <td className="fw-semibold">{formatINR(item.price, item.listing_type)}</td>
                        <td>
                          <span
                            className={`ea-status-pill ${
                              item.status === 'APPROVED'
                                ? 'ea-status-approved'
                                : item.status === 'REJECTED'
                                  ? 'ea-status-rejected'
                                  : 'ea-status-pending'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <Link to={`/properties/${item.id}/edit`} className="btn btn-sm btn-outline-dark">
                              <Edit3 size={14} />
                            </Link>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(item.id)}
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
            )}
          </div>
        ) : (
          <div className="ea-surface p-4">
            {receivedEnquiries.length === 0 ? (
              <p className="text-muted-luxury mb-0">No client enquiries received yet.</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {receivedEnquiries.map((enq) => (
                  <div className="border rounded p-3" key={enq.id}>
                    <div className="d-flex justify-content-between align-items-start mb-1">
                      <Link to={`/properties/${enq.property_id}`} className="fw-bold text-dark">
                        {enq.property_title}
                      </Link>
                      <small className="text-muted-luxury">{formatDate(enq.created_at)}</small>
                    </div>
                    <div className="small text-muted-luxury mb-2">
                      Client: <strong>{enq.name}</strong> &middot; {enq.email} &middot; {enq.phone}
                    </div>
                    <p className="small mb-0">{enq.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
