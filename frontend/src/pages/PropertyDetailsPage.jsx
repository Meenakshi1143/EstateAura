import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Bath,
  BedDouble,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Hourglass,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Send,
  Sofa,
  UserCheck,
} from 'lucide-react';
import ImageLightbox from '../components/ImageLightbox';
import PropertyCard from '../components/PropertyCard';
import { useAuth, useFavourites, useToast } from '../hooks/useAuth';
import { enquiryService } from '../services/marketplaceService';
import { propertyService } from '../services/propertyService';
import { formatArea, formatDate, formatExactINR, formatINR, resolveImageUrl, statusClass, statusLabel } from '../utils/formatters';
import SEOHead from '../components/SEOHead';

function propertyMetaDescription(property) {
  const description = (property.description || '').replace(/\s+/g, ' ').trim();
  if (description) return description.slice(0, 160);
  return `View ${property.title} in ${property.locality}, ${property.city}.`;
}

export default function PropertyDetailsPage({ initialData = null }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { isFavourite, toggleFavourite } = useFavourites();
  const { showToast } = useToast();

  const initialProperty = initialData?.property && String(initialData.property.id) === String(id)
    && initialData.property.status === 'APPROVED'
    ? initialData.property
    : null;

  const [property, setProperty] = useState(initialProperty);
  const [similar, setSimilar] = useState(initialProperty ? (initialData.similar_properties || []) : []);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [loading, setLoading] = useState(!initialProperty);
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);

  const [enquiry, setEnquiry] = useState({
    name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    message: '',
  });

  useEffect(() => {
    if (user) {
      setEnquiry((prev) => ({
        ...prev,
        name: prev.name || user.full_name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    let mounted = true;
    if (!initialProperty) {
      setLoading(true);
      setProperty(null);
      setSimilar([]);
    }
    setActiveImgIdx(0);
    propertyService
      .getById(id)
      .then((res) => {
        if (mounted) {
          setProperty(res.property);
          setSimilar(res.similar_properties || []);
        }
      })
      .catch(() => {
        if (mounted && !initialProperty) setProperty(null);
      })
      .finally(() => {
        if (mounted && !initialProperty) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id, initialProperty]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <SEOHead title="Property Details | EstateAura" description="Property listing details." noIndex />
        <div className="spinner-border text-warning" role="status" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="container py-5 text-center">
        <SEOHead title="Property Not Found | EstateAura" description="This property listing is unavailable." noIndex />
        <div className="ea-surface p-5">
          <h2 className="h3 fw-bold ea-heading-inherit">Property Not Found</h2>
          <p className="text-muted-luxury">
            This listing may be pending moderation or is no longer available.
          </p>
          <Link to="/properties" className="btn btn-gold">
            Browse Properties
          </Link>
        </div>
      </div>
    );
  }

  const images =
    property.images && property.images.length > 0
      ? property.images
      : [{ image_url: property.primary_image || '/placeholder-property.svg' }];
  const fav = isFavourite(property.id);
  const isPublicListing = property.status === 'APPROVED';
  const isClosed = property.status === 'SOLD' || property.status === 'RENTED';
  const isOwnListing = Boolean(user && user.id === property.user_id);
  const seoImage = property.primary_image || property.images?.[0]?.image_url || property.images?.[0]?.file_path;

  const handleToggleFav = async () => {
    if (!isAuthenticated) {
      showToast('Please login to save favourites.', 'warning');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleFavourite(property.id);
      showToast(added ? 'Saved to favourites.' : 'Removed from favourites.');
    } catch {
      showToast('Failed to update favourites.', 'error');
    }
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please login to send an enquiry to the owner or agent.', 'warning');
      navigate('/login');
      return;
    }
    setSubmittingEnquiry(true);
    try {
      await enquiryService.create({
        property_id: property.id,
        ...enquiry,
      });
      showToast('Enquiry sent. You can follow its status in your dashboard.');
      setEnquiry((prev) => ({ ...prev, message: '' }));
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit enquiry.', 'error');
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const nextGallery = () => setActiveImgIdx((prev) => (prev + 1) % images.length);
  const prevGallery = () => setActiveImgIdx((prev) => (prev - 1 + images.length) % images.length);

  return (
    <div className="ea-section-cream py-5">
      <SEOHead
        title={`${property.title} in ${property.city} | EstateAura`}
        description={propertyMetaDescription(property)}
        canonicalPath={`/properties/${property.id}`}
        image={seoImage ? resolveImageUrl(seoImage) : undefined}
        noIndex={!isPublicListing}
      />
      <div className="container">
        {/* Breadcrumb */}
        <nav aria-label="breadcrumb" className="mb-3">
          <ol className="breadcrumb small">
            <li className="breadcrumb-item">
              <Link to="/">Home</Link>
            </li>
            <li className="breadcrumb-item">
              <Link to="/properties">Properties</Link>
            </li>
            <li className="breadcrumb-item active" aria-current="page">
              {property.city}
            </li>
          </ol>
        </nav>

        {/* Title Header */}
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-end gap-3 mb-4">
          <div>
            <div className="d-flex flex-wrap gap-2 mb-2">
              <span className="ea-badge-listing">{property.listing_type === 'Rent' ? 'For Rent' : 'For Sale'}</span>
              <span className="ea-badge-type border">{property.property_type}</span>
              {property.status !== 'APPROVED' && (
                <span className={statusClass(property.status)}>{statusLabel(property.status)}</span>
              )}
              {property.is_sample && <span className="ea-badge-sample">Sample listing</span>}
            </div>
            <h1 className="ea-section-title mb-1">{property.title}</h1>
            <p className="text-muted-luxury d-flex align-items-center gap-1 mb-0">
              <MapPin size={16} className="text-gold" />
              <span>{property.address}, {property.locality}, {property.city}</span>
            </p>
            {property.created_at && (
              <p className="small text-muted-luxury d-flex align-items-center gap-1 mt-1 mb-0">
                <CalendarDays size={14} /> Posted on {formatDate(property.created_at)}
              </p>
            )}
          </div>

          <div className="text-lg-end">
            <div className="ea-price-tag" style={{ fontSize: '2.1rem' }}>
              {formatINR(property.price, property.listing_type)}
            </div>
            <small className="text-muted-luxury d-block mb-2">
              {formatExactINR(property.price)} {property.listing_type === 'Rent' ? 'per month' : ''}
            </small>
            <button
              type="button"
              className={`btn btn-sm ${fav ? 'btn-gold' : 'btn-outline-dark-luxury'} d-inline-flex align-items-center gap-2`}
              onClick={handleToggleFav}
            >
              <Heart size={15} fill={fav ? 'currentColor' : 'none'} />
              {fav ? 'Saved in Favourites' : 'Save Property'}
            </button>
          </div>
        </div>

        {property.status === 'PENDING' && (
          <div className="ea-surface p-3 mb-3 small" style={{ background: 'var(--ea-warning-bg)' }}>
            <strong>Waiting for admin approval.</strong> Only you{user?.role === 'ADMIN' ? ' (as admin) and the owner' : ''} can see this page until it is approved.
          </div>
        )}
        {property.status === 'REJECTED' && (
          <div className="ea-surface p-3 mb-3 small" style={{ background: 'var(--ea-danger-bg)' }}>
            <strong className="text-danger">This listing was rejected.</strong> Reason: {property.rejection_reason || 'Not given.'}{' '}
            {isOwnListing && <Link to={`/properties/${property.id}/edit`} className="fw-semibold text-danger">Fix and resubmit</Link>}
          </div>
        )}
        {isClosed && (
          <div className="ea-surface p-3 mb-3 border-start border-4" style={{ borderColor: 'var(--ea-black)' }}>
            <strong className="text-navy">This property has been {statusLabel(property.status).toLowerCase()}.</strong>{' '}
            <span className="text-muted-luxury small">It stays here for reference. See similar properties below.</span>
          </div>
        )}
        {property.is_sample && (
          <div className="ea-surface p-3 mb-3 small" style={{ background: 'var(--ea-warning-bg)' }}>
            This is a <strong>sample listing</strong> added for demonstration. It is not a real property for sale or rent.
          </div>
        )}

        {/* Gallery */}
        <div className="ea-surface p-3 mb-4">
          <div className="position-relative rounded overflow-hidden bg-dark" style={{ height: '460px' }}>
            <img
              src={resolveImageUrl(images[activeImgIdx]?.image_url || images[activeImgIdx]?.file_path)}
              alt={`${property.title} in ${property.locality}, ${property.city}`}
              className="w-100 h-100"
              style={{ objectFit: 'cover', cursor: 'zoom-in' }}
              onClick={() => setLightboxIdx(activeImgIdx)}
              onError={(e) => {
                e.currentTarget.src = '/placeholder-property.svg';
                e.currentTarget.alt = 'Property image unavailable';
              }}
            />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="ea-lightbox-nav start-0 ms-3"
                  onClick={prevGallery}
                  aria-label="Previous gallery image"
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  className="ea-lightbox-nav end-0 me-3"
                  onClick={nextGallery}
                  aria-label="Next gallery image"
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}

            <button
              type="button"
              className="btn btn-dark btn-sm position-absolute bottom-0 end-0 m-3 opacity-75"
              onClick={() => setLightboxIdx(activeImgIdx)}
            >
              View photos ({activeImgIdx + 1}/{images.length})
            </button>
          </div>

          {images.length > 1 && (
            <div className="d-flex gap-2 mt-3 overflow-auto pb-1">
              {images.map((img, idx) => (
                <button
                  type="button"
                  key={img.id || idx}
                  className={`p-0 border rounded overflow-hidden flex-shrink-0 ${
                    idx === activeImgIdx ? 'border-2 border-dark' : 'border-0 opacity-75'
                  }`}
                  style={{ width: '110px', height: '72px' }}
                  onClick={() => setActiveImgIdx(idx)}
                >
                  <img
                    src={resolveImageUrl(img.image_url || img.file_path)}
                    alt={`${property.title} in ${property.locality}, ${property.city} — photo ${idx + 1}`}
                    className="w-100 h-100"
                    style={{ objectFit: 'cover' }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Contact Column */}
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="ea-surface p-4 mb-4">
              <h2 className="h4 fw-bold mb-3 ea-heading-inherit">Key Specifications</h2>
              <div className="row g-3 text-center">
                {Number(property.bedrooms) > 0 && (
                <div className="col-6 col-md-3">
                  <div className="p-3 rounded bg-light">
                    <BedDouble size={22} className="text-gold mb-1" />
                    <div className="fw-bold">{property.bedrooms ?? 0}</div>
                    <small className="text-muted-luxury">Bedrooms</small>
                  </div>
                </div>
                )}
                <div className="col-6 col-md-3">
                  <div className="p-3 rounded bg-light">
                    <Bath size={22} className="text-gold mb-1" />
                    <div className="fw-bold">{property.bathrooms ?? 0}</div>
                    <small className="text-muted-luxury">Bathrooms</small>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-3 rounded bg-light">
                    <Maximize2 size={22} className="text-gold mb-1" />
                    <div className="fw-bold">{formatArea(property.area_sqft)}</div>
                    <small className="text-muted-luxury">Total Area</small>
                  </div>
                </div>
                <div className="col-6 col-md-3">
                  <div className="p-3 rounded bg-light">
                    <Sofa size={22} className="text-gold mb-1" />
                    <div className="fw-bold">{property.furnishing || 'N/A'}</div>
                    <small className="text-muted-luxury">Furnishing</small>
                  </div>
                </div>
                {property.property_age && (
                  <div className="col-6 col-md-3">
                    <div className="p-3 rounded bg-light">
                      <Hourglass size={22} className="text-gold mb-1" />
                      <div className="fw-bold">{property.property_age}</div>
                      <small className="text-muted-luxury">Property Age</small>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="ea-surface p-4 mb-4">
              <h2 className="h4 fw-bold mb-3 ea-heading-inherit">About This Property</h2>
              <p className="text-dark mb-0" style={{ lineHeight: 1.8, whiteSpace: 'pre-line' }}>
                {property.description}
              </p>
            </div>

            <div className="ea-surface p-4">
              <h2 className="h4 fw-bold mb-3 ea-heading-inherit">Amenities &amp; Features</h2>
              {property.amenities && property.amenities.length > 0 ? (
                <div className="row g-2">
                  {property.amenities.map((a) => (
                    <div className="col-sm-6 col-md-4" key={a}>
                      <div className="d-flex align-items-center gap-2 p-2 rounded bg-light small fw-medium">
                        <Check size={16} className="text-gold flex-shrink-0" />
                        <span>{a}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="small text-muted-luxury mb-0">Standard residential utilities included.</p>
              )}
            </div>
          </div>

          <div className="col-lg-4">
            <div className="ea-surface p-4 sticky-top" style={{ top: '90px' }}>
              <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
                <div
                  className="rounded-circle bg-dark text-white d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: '48px', height: '48px' }}
                >
                  <UserCheck size={22} />
                </div>
                <div>
                  <small className="text-uppercase text-gold fw-bold" style={{ fontSize: '0.7rem' }}>
                    {property.owner_role === 'AGENT' ? 'Agent' : 'Property Owner'}
                  </small>
                  <h2 className="h5 fw-bold mb-0 ea-heading-inherit">{property.owner_name || 'Property representative'}</h2>
                </div>
              </div>

              <div className="small d-flex flex-column gap-2 mb-3">
                {property.owner_phone && (
                  <div className="d-flex align-items-center gap-2">
                    <Phone size={15} className="text-gold" />
                    <span>{property.owner_phone}</span>
                  </div>
                )}
                {property.owner_email && (
                  <div className="d-flex align-items-center gap-2">
                    <Mail size={15} className="text-gold" />
                    <span className="text-break">{property.owner_email}</span>
                  </div>
                )}
              </div>

              {property.owner_phone && !isOwnListing && (
                <a
                  href={`tel:${property.owner_phone.replace(/\s+/g, '')}`}
                  className="btn btn-obsidian w-100 mb-3 d-inline-flex align-items-center justify-content-center gap-2"
                >
                  <Phone size={15} /> Contact Owner
                </a>
              )}

              {property.status !== 'APPROVED' && !isOwnListing ? (
                <div className="small text-muted-luxury border-top pt-3">
                  Enquiries are open only while a listing is approved and available.
                </div>
              ) : isOwnListing ? (
                <div className="small text-muted-luxury border-top pt-3">
                  This is your listing. Enquiries from buyers appear in your{' '}
                  <Link to="/dashboard/user" className="text-gold fw-semibold">dashboard</Link>.
                </div>
              ) : (
              <>
              <h2 className="h6 fw-bold mb-3 ea-heading-inherit" id="send-enquiry">Send Enquiry</h2>
              <form onSubmit={handleEnquirySubmit} className="d-flex flex-column gap-2">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Your Name"
                  value={enquiry.name}
                  onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                  required
                />
                <input
                  type="email"
                  className="form-control form-control-sm"
                  placeholder="Your Email"
                  value={enquiry.email}
                  onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })}
                  required
                />
                <input
                  type="tel"
                  className="form-control form-control-sm"
                  placeholder="Phone Number"
                  value={enquiry.phone}
                  onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                  required
                />
                <textarea
                  rows="3"
                  className="form-control form-control-sm"
                  placeholder="I am interested in scheduling a viewing for this property..."
                  value={enquiry.message}
                  onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
                  required
                />
                <button
                  type="submit"
                  className="btn btn-gold w-100 mt-1 d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={submittingEnquiry}
                >
                  <Send size={15} />
                  <span>{submittingEnquiry ? 'Sending...' : 'Send Enquiry'}</span>
                </button>
                <small className="text-muted-luxury">Track the reply status in your dashboard.</small>
              </form>
              </>
              )}
            </div>
          </div>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section className="mt-5 pt-4">
            <h2 className="ea-section-title mb-3">Similar Properties</h2>
            <div className="row g-4">
              {similar.map((item) => (
                <div className="col-lg-4 col-md-6" key={item.id}>
                  <PropertyCard property={item} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <ImageLightbox
        images={images}
        currentIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onPrev={() => setLightboxIdx((prev) => (prev - 1 + images.length) % images.length)}
        onNext={() => setLightboxIdx((prev) => (prev + 1) % images.length)}
        altBase={`${property.title} in ${property.locality}, ${property.city}`}
      />
    </div>
  );
}
