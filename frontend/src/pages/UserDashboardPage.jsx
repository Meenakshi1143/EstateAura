import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Edit3,
  Heart,
  Mail,
  PlusCircle,
  Settings,
  Trash2,
  User,
} from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import { useAuth, useFavourites, useToast } from '../hooks/useAuth';
import { enquiryService } from '../services/marketplaceService';
import { propertyService } from '../services/propertyService';
import { formatDate, formatINR, resolveImageUrl } from '../utils/formatters';

export default function UserDashboardPage() {
  const { user } = useAuth();
  const { favourites } = useFavourites();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('properties');
  const [myProperties, setMyProperties] = useState([]);
  const [myEnquiries, setMyEnquiries] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [propsRes, myEnqRes, recEnqRes] = await Promise.all([
        propertyService.getMyListings(),
        enquiryService.getMyEnquiries(),
        enquiryService.getReceivedEnquiries(),
      ]);
      setMyProperties(propsRes.properties || []);
      setMyEnquiries(myEnqRes.enquiries || []);
      setReceivedEnquiries(recEnqRes.enquiries || []);
    } catch {
      showToast('Failed to load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this property?')) return;
    try {
      await propertyService.remove(id);
      setMyProperties((prev) => prev.filter((p) => p.id !== id));
      showToast('Property deleted.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  return (
    <div className="ea-section-cream py-5 min-vh-100">
      <div className="container">
        {/* Header */}
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div>
            <span className="ea-eyebrow">Member Portal</span>
            <h1 className="ea-section-title mb-0">Welcome, {user?.full_name}</h1>
          </div>
          <div className="d-flex gap-2">
            <Link to="/profile" className="btn btn-outline-dark-luxury btn-sm d-inline-flex align-items-center gap-1">
              <Settings size={15} />
              Account Settings
            </Link>
            <Link to="/post-property" className="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
              <PlusCircle size={15} />
              Add Property
            </Link>
          </div>
        </div>

        {/* Profile Overview & Stats */}
        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <div className="ea-stat-card">
              <small className="text-muted-luxury d-block">Profile Overview</small>
              <strong className="d-flex align-items-center gap-2 mt-1">
                <User size={16} className="text-gold" />
                {user?.role} &middot; {user?.city || 'India'}
              </strong>
            </div>
          </div>
          <div className="col-md-3">
            <div className="ea-stat-card">
              <small className="text-muted-luxury d-block">My Properties</small>
              <strong className="fs-4">{myProperties.length}</strong>
            </div>
          </div>
          <div className="col-md-3">
            <div className="ea-stat-card">
              <small className="text-muted-luxury d-block">Saved Favourites</small>
              <strong className="fs-4">{favourites.length}</strong>
            </div>
          </div>
          <div className="col-md-3">
            <div className="ea-stat-card">
              <small className="text-muted-luxury d-block">My Enquiries</small>
              <strong className="fs-4">{myEnquiries.length}</strong>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="d-flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'properties' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('properties')}
          >
            <Building2 size={15} className="me-1" />
            My Properties ({myProperties.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'favourites' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('favourites')}
          >
            <Heart size={15} className="me-1" />
            My Favourites ({favourites.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'enquiries' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('enquiries')}
          >
            <Mail size={15} className="me-1" />
            Sent Enquiries ({myEnquiries.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'received' ? 'btn-obsidian' : 'btn-outline-dark-luxury'}`}
            onClick={() => setActiveTab('received')}
          >
            <Mail size={15} className="me-1" />
            Received Enquiries ({receivedEnquiries.length})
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
                {myProperties.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-muted-luxury mb-3">You have not posted any properties yet.</p>
                    <Link to="/post-property" className="btn btn-gold btn-sm">
                      Post Your First Property
                    </Link>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table align-middle mb-0">
                      <thead>
                        <tr className="small text-uppercase text-muted-luxury">
                          <th>Property</th>
                          <th>Type</th>
                          <th>Price</th>
                          <th>Status</th>
                          <th className="text-end">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myProperties.map((prop) => (
                          <tr key={prop.id}>
                            <td>
                              <div className="d-flex align-items-center gap-3">
                                <img
                                  src={resolveImageUrl(prop.primary_image)}
                                  alt={prop.title}
                                  className="rounded"
                                  style={{ width: '64px', height: '48px', objectFit: 'cover' }}
                                  onError={(e) => {
                                    e.currentTarget.src = '/placeholder-property.svg';
                                  }}
                                />
                                <div>
                                  <Link to={`/properties/${prop.id}`} className="fw-bold text-dark">
                                    {prop.title}
                                  </Link>
                                  <div className="small text-muted-luxury">
                                    {prop.locality}, {prop.city}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="small">
                              {prop.listing_type} &middot; {prop.property_type}
                            </td>
                            <td className="fw-semibold">{formatINR(prop.price, prop.listing_type)}</td>
                            <td>
                              <span
                                className={`ea-status-pill ${
                                  prop.status === 'APPROVED'
                                    ? 'ea-status-approved'
                                    : prop.status === 'REJECTED'
                                      ? 'ea-status-rejected'
                                      : 'ea-status-pending'
                                }`}
                              >
                                {prop.status}
                              </span>
                            </td>
                            <td className="text-end">
                              <div className="d-inline-flex gap-2">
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
                                  onClick={() => handleDelete(prop.id)}
                                  title="Delete Property"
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
            )}

            {activeTab === 'favourites' && (
              <div>
                {favourites.length === 0 ? (
                  <div className="ea-surface p-5 text-center text-muted-luxury">
                    No saved properties yet. Tap the heart icon on any listing to save it here.
                  </div>
                ) : (
                  <div className="row g-4">
                    {favourites.map((prop) => (
                      <div className="col-md-6 col-lg-4" key={prop.id}>
                        <PropertyCard property={prop} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'enquiries' && (
              <div className="ea-surface p-4">
                {myEnquiries.length === 0 ? (
                  <p className="text-muted-luxury mb-0">You have not sent any property enquiries yet.</p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {myEnquiries.map((enq) => (
                      <div className="border rounded p-3" key={enq.id}>
                        <div className="d-flex justify-content-between align-items-start mb-1">
                          <Link to={`/properties/${enq.property_id}`} className="fw-bold text-dark">
                            {enq.property_title || `Property #${enq.property_id}`}
                          </Link>
                          <small className="text-muted-luxury">{formatDate(enq.created_at)}</small>
                        </div>
                        <p className="small mb-0 text-dark">{enq.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'received' && (
              <div className="ea-surface p-4">
                {receivedEnquiries.length === 0 ? (
                  <p className="text-muted-luxury mb-0">No enquiries received for your properties yet.</p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {receivedEnquiries.map((enq) => (
                      <div className="border rounded p-3" key={enq.id}>
                        <div className="d-flex justify-content-between align-items-start mb-1">
                          <strong>{enq.property_title}</strong>
                          <small className="text-muted-luxury">{formatDate(enq.created_at)}</small>
                        </div>
                        <div className="small text-muted-luxury mb-2">
                          From: <strong>{enq.name}</strong> ({enq.email} &middot; {enq.phone})
                        </div>
                        <p className="small mb-0 text-dark">{enq.message}</p>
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
