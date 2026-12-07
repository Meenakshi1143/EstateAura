import { Link, useNavigate } from 'react-router-dom';
import { Bath, BedDouble, Clock, Heart, MapPin, Maximize2 } from 'lucide-react';
import { useAuth, useFavourites, useToast } from '../hooks/useAuth';
import { formatArea, formatINR, resolveImageUrl, statusClass, statusLabel, timeAgo } from '../utils/formatters';

export default function PropertyCard({ property }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { isFavourite, toggleFavourite } = useFavourites();
  const { showToast } = useToast();

  const fav = isFavourite(property.id);
  const primaryImage =
    property.primary_image ||
    property.images?.[0]?.image_url ||
    property.images?.[0]?.file_path ||
    '';
  const closed = property.status === 'SOLD' || property.status === 'RENTED';
  const hasRooms = Number(property.bedrooms) > 0;

  const handleFavouriteClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      showToast('Please sign in to save properties to your favourites.', 'warning');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleFavourite(property.id);
      showToast(added ? 'Added to your favourites.' : 'Removed from your favourites.', 'success');
    } catch {
      showToast('Could not update favourites. Please try again.', 'error');
    }
  };

  return (
    <article className="ea-property-card">
      <div className="ea-card-img-wrap">
        <Link to={`/properties/${property.id}`} aria-label={property.title}>
          <img
            src={resolveImageUrl(primaryImage)}
            alt={`${property.title} in ${property.locality}, ${property.city}`}
            loading="lazy"
            style={closed ? { filter: 'grayscale(0.6)' } : undefined}
            onError={(e) => {
              e.currentTarget.src = '/placeholder-property.svg';
              e.currentTarget.alt = 'Property image unavailable';
            }}
          />
        </Link>

        <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between align-items-start">
          <div className="d-flex gap-2 flex-wrap">
            <span className="ea-badge-listing">{property.listing_type === 'Rent' ? 'For Rent' : 'For Sale'}</span>
            <span className="ea-badge-type">{property.property_type}</span>
          </div>
          <button
            type="button"
            className={`ea-fav-btn ${fav ? 'active' : ''}`}
            onClick={handleFavouriteClick}
            aria-label={fav ? 'Remove from favourites' : 'Add to favourites'}
            title={fav ? 'Remove from favourites' : 'Save to favourites'}
          >
            <Heart size={17} fill={fav ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="position-absolute bottom-0 start-0 m-3 d-flex gap-2">
          {closed && <span className="ea-badge-closed">{statusLabel(property.status)}</span>}
          {property.status && !closed && property.status !== 'APPROVED' && (
            <span className={statusClass(property.status)}>{statusLabel(property.status)}</span>
          )}
          {property.is_sample && <span className="ea-badge-sample">Sample listing</span>}
        </div>
      </div>

      <div className="p-3 p-md-4 d-flex flex-column flex-grow-1">
        <div className="d-flex justify-content-between align-items-baseline mb-1">
          <span className="ea-price-tag">{formatINR(property.price, property.listing_type)}</span>
          {property.created_at && (
            <small className="text-muted-luxury d-inline-flex align-items-center gap-1">
              <Clock size={12} />
              {timeAgo(property.created_at)}
            </small>
          )}
        </div>

        <Link to={`/properties/${property.id}`} className="text-decoration-none">
          <h3 className="fw-bold mb-1 text-dark ea-heading-inherit" style={{ fontSize: '1.02rem' }}>
            {property.title}
          </h3>
        </Link>

        <p className="small text-muted-luxury d-flex align-items-center gap-1 mb-3">
          <MapPin size={14} className="text-gold flex-shrink-0" />
          <span className="text-truncate">
            {property.locality}, {property.city}
          </span>
        </p>

        <div className="ea-spec-row mb-3 mt-auto">
          {hasRooms && (
            <span className="ea-spec"><BedDouble size={14} /> {property.bedrooms} BHK</span>
          )}
          {Number(property.bathrooms) > 0 && (
            <span className="ea-spec"><Bath size={14} /> {property.bathrooms} Bath</span>
          )}
          <span className="ea-spec"><Maximize2 size={13} /> {formatArea(property.area_sqft)}</span>
          {property.property_age && <span className="ea-spec">{property.property_age}</span>}
        </div>

        <Link to={`/properties/${property.id}`} className="btn btn-outline-dark-luxury w-100 btn-sm py-2">
          View Details
        </Link>
      </div>
    </article>
  );
}
