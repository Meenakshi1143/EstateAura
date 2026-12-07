import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  Heart,
  Inbox,
  LayoutGrid,
  PlusCircle,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import PropertyCard from '../components/PropertyCard';
import { useAuth, useFavourites, useToast } from '../hooks/useAuth';
import { enquiryService } from '../services/marketplaceService';
import { propertyService } from '../services/propertyService';
import {
  ENQUIRY_STATUSES,
  formatDate,
  formatINR,
  resolveImageUrl,
  statusClass,
  statusLabel,
} from '../utils/formatters';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'properties', label: 'My Properties', icon: Building2 },
  { id: 'favourites', label: 'Favourites', icon: Heart },
  { id: 'received', label: 'Enquiries Received', icon: Inbox },
  { id: 'sent', label: 'Enquiries Sent', icon: Send },
];

function EnquiryCard({ enq, owner, onStatus }) {
  return (
    <div className="border rounded-3 p-3 bg-white">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">
        <Link to={`/properties/${enq.property_id}`} className="fw-bold text-dark">
          {enq.property_title || `Property #${enq.property_id}`}
        </Link>
        <div className="d-flex align-items-center gap-2">
          <span className={statusClass(enq.status)}>{statusLabel(enq.status)}</span>
          <small className="text-muted-luxury">{formatDate(enq.created_at)}</small>
        </div>
      </div>
      {owner && (
        <div className="small text-muted-luxury mb-2">
          From <strong className="text-dark">{enq.name}</strong> · <a href={`mailto:${enq.email}`}>{enq.email}</a> ·{' '}
          <a href={`tel:${enq.phone}`}>{enq.phone}</a>
        </div>
      )}
      <p className="small mb-0">{enq.message}</p>
      {owner && (
        <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
          <small className="text-muted-luxury">Mark as:</small>
          {ENQUIRY_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className={`ea-chip py-1 ${enq.status === s ? 'active' : ''}`}
              onClick={() => onStatus(enq.id, s)}
              disabled={enq.status === s}
            >
              {statusLabel(s)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function UserDashboardPage() {
  const { user } = useAuth();
  const { favourites } = useFavourites();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [myProperties, setMyProperties] = useState([]);
  const [myEnquiries, setMyEnquiries] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState(null);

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

  const counts = useMemo(() => ({
    properties: myProperties.length,
    live: myProperties.filter((p) => p.status === 'APPROVED').length,
    pending: myProperties.filter((p) => p.status === 'PENDING').length,
    rejected: myProperties.filter((p) => p.status === 'REJECTED').length,
    closed: myProperties.filter((p) => p.status === 'SOLD' || p.status === 'RENTED').length,
    favourites: favourites.length,
    received: receivedEnquiries.length,
    newReceived: receivedEnquiries.filter((e) => e.status === 'NEW').length,
    sent: myEnquiries.length,
  }), [myProperties, favourites, receivedEnquiries, myEnquiries]);

  const handleDelete = async (id) => {
    setToDelete(null);
    try {
      await propertyService.remove(id);
      setMyProperties((prev) => prev.filter((p) => p.id !== id));
      showToast('Property deleted.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  const handleListingStatus = async (prop, status) => {
    try {
      const res = await propertyService.updateStatus(prop.id, status);
      setMyProperties((prev) => prev.map((p) => (p.id === prop.id ? res.property : p)));
      showToast(status === 'APPROVED' ? 'Listing is live again.' : `Marked as ${statusLabel(status).toLowerCase()}.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update the listing.', 'error');
    }
  };

  const handleEnquiryStatus = async (id, status) => {
    try {
      const res = await enquiryService.updateStatus(id, status);
      setReceivedEnquiries((prev) => prev.map((e) => (e.id === id ? res.enquiry : e)));
      showToast(`Enquiry marked as ${statusLabel(status).toLowerCase()}.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update the enquiry.', 'error');
    }
  };

  const tabCount = { properties: counts.properties, favourites: counts.favourites, received: counts.received, sent: counts.sent };

  return (
    <div className="ea-section-cream py-4 py-md-5 min-vh-100">
      <div className="container">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
          <div>
            <span className="ea-eyebrow">My Dashboard</span>
            <h1 className="ea-section-title mb-0">Hi, {user?.full_name?.split(' ')[0]}</h1>
            <p className="text-muted-luxury mb-0 small">Buying, renting and selling, all in one place.</p>
          </div>
          <Link to="/post-property" className="btn btn-gold d-inline-flex align-items-center gap-2 align-self-md-center">
            <PlusCircle size={16} /> Add Property
          </Link>
        </div>

        <div className="ea-dash-shell">
          <nav className="ea-dash-nav" aria-label="Dashboard sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={activeTab === t.id ? 'active' : ''}
                onClick={() => setActiveTab(t.id)}
              >
                <t.icon size={16} /> {t.label}
                {tabCount[t.id] !== undefined && <span className="ea-dash-count">{tabCount[t.id]}</span>}
              </button>
            ))}
            <Link to="/post-property"><PlusCircle size={16} /> Add Property</Link>
            <Link to="/notifications"><Bell size={16} /> Notifications</Link>
            <Link to="/profile"><User size={16} /> Profile</Link>
          </nav>

          <div>
            {loading ? (
              <div className="text-center py-5"><div className="spinner-border text-warning" role="status" /></div>
            ) : (
              <>
                {activeTab === 'overview' && (
                  <>
                    <div className="row g-3 mb-4">
                      {[
                        ['My listings', counts.properties, 'properties'],
                        ['Approved', counts.live, 'properties'],
                        ['Waiting for approval', counts.pending, 'properties'],
                        ['Rejected', counts.rejected, 'properties'],
                        ['Sold / rented', counts.closed, 'properties'],
                        ['Favourites', counts.favourites, 'favourites'],
                        ['New enquiries', counts.newReceived, 'received'],
                        ['Enquiries sent', counts.sent, 'sent'],
                      ].map(([label, value, tab]) => (
                        <div className="col-6 col-xl-4" key={label}>
                          <button type="button" className="ea-stat-card w-100 text-start border" onClick={() => setActiveTab(tab)}>
                            <small className="text-muted-luxury d-block">{label}</small>
                            <strong className="fs-3 text-navy">{value}</strong>
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="ea-surface p-4">
                      <h2 className="h6 fw-bold mb-3 ea-heading-inherit">Latest enquiries on your listings</h2>
                      {receivedEnquiries.length === 0 ? (
                        <p className="text-muted-luxury small mb-0">
                          No enquiries yet. Listings with 5+ photos and a clear description get more interest.
                        </p>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {receivedEnquiries.slice(0, 3).map((enq) => (
                            <EnquiryCard key={enq.id} enq={enq} owner onStatus={handleEnquiryStatus} />
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {activeTab === 'properties' && (
                  <div className="ea-surface">
                    {myProperties.length === 0 ? (
                      <div className="text-center p-5">
                        <p className="text-muted-luxury mb-3">You have not listed any properties yet.</p>
                        <Link to="/post-property" className="btn btn-gold btn-sm">List your first property</Link>
                      </div>
                    ) : (
                      myProperties.map((prop) => {
                        const closedStatus = prop.listing_type === 'Rent' ? 'RENTED' : 'SOLD';
                        return (
                          <div className="ea-listing-row" key={prop.id}>
                            <img
                              src={resolveImageUrl(prop.primary_image)}
                              alt=""
                              onError={(e) => { e.currentTarget.src = '/placeholder-property.svg'; }}
                            />
                            <div className="min-w-0">
                              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                <span className={statusClass(prop.status)}>{statusLabel(prop.status)}</span>
                                <small className="text-muted-luxury">Posted {formatDate(prop.created_at)}</small>
                              </div>
                              <Link to={`/properties/${prop.id}`} className="fw-bold text-dark d-block text-truncate">{prop.title}</Link>
                              <small className="text-muted-luxury">
                                {formatINR(prop.price, prop.listing_type)} · {prop.locality}, {prop.city}
                              </small>
                              {prop.status === 'REJECTED' && (
                                <div className="small text-danger mt-1">
                                  Rejected: {prop.rejection_reason || 'No reason given.'}
                                </div>
                              )}
                              {prop.status === 'PENDING' && (
                                <div className="small text-muted-luxury mt-1">Waiting for admin approval. Only you can see it.</div>
                              )}
                            </div>
                            <div className="d-flex flex-wrap gap-2 justify-content-end">
                              {prop.status === 'APPROVED' && (
                                <button type="button" className="btn btn-sm btn-outline-dark-luxury d-inline-flex align-items-center gap-1" onClick={() => handleListingStatus(prop, closedStatus)}>
                                  <CheckCircle2 size={14} /> Mark {statusLabel(closedStatus).toLowerCase()}
                                </button>
                              )}
                              {prop.status === 'REJECTED' && (
                                <Link to={`/properties/${prop.id}/edit`} className="btn btn-sm btn-gold">
                                  Fix and resubmit
                                </Link>
                              )}
                              {(prop.status === 'SOLD' || prop.status === 'RENTED') && (
                                <button type="button" className="btn btn-sm btn-outline-gold" onClick={() => handleListingStatus(prop, 'APPROVED')}>
                                  Relist
                                </button>
                              )}
                              <Link to={`/properties/${prop.id}`} className="btn btn-sm btn-light rounded-pill" title="View"><Eye size={14} /></Link>
                              <Link to={`/properties/${prop.id}/edit`} className="btn btn-sm btn-light rounded-pill" title="Edit"><Edit3 size={14} /></Link>
                              <button type="button" className="btn btn-sm btn-light rounded-pill text-danger" onClick={() => setToDelete(prop)} title="Delete"><Trash2 size={14} /></button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {activeTab === 'favourites' && (
                  favourites.length === 0 ? (
                    <div className="ea-surface p-5 text-center text-muted-luxury">
                      No saved properties yet. Tap the heart on any listing to save it here.
                    </div>
                  ) : (
                    <div className="row g-4">
                      {favourites.map((prop) => (
                        <div className="col-md-6 col-xl-4" key={prop.id}>
                          <PropertyCard property={prop} />
                        </div>
                      ))}
                    </div>
                  )
                )}

                {activeTab === 'received' && (
                  receivedEnquiries.length === 0 ? (
                    <div className="ea-surface p-5 text-center text-muted-luxury">No enquiries on your listings yet.</div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      <p className="small text-muted-luxury mb-0">
                        Updating an enquiry only changes its status for you and the sender. Your listing stays live until you mark it sold or rented.
                      </p>
                      {receivedEnquiries.map((enq) => (
                        <EnquiryCard key={enq.id} enq={enq} owner onStatus={handleEnquiryStatus} />
                      ))}
                    </div>
                  )
                )}

                {activeTab === 'sent' && (
                  myEnquiries.length === 0 ? (
                    <div className="ea-surface p-5 text-center text-muted-luxury">
                      You have not sent any enquiries yet. <Link to="/properties" className="text-gold fw-semibold">Explore properties</Link>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {myEnquiries.map((enq) => (
                        <EnquiryCard key={enq.id} enq={enq} />
                      ))}
                    </div>
                  )
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this listing?"
        message={toDelete ? `"${toDelete.title}" and its photos will be deleted. This cannot be undone.` : ''}
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setToDelete(null)}
        onConfirm={() => handleDelete(toDelete.id)}
      />
    </div>
  );
}