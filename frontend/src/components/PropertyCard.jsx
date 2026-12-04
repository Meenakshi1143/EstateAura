import { Link, useNavigate } from 'react-router-dom';
import { Bath, BedDouble, Heart, MapPin, Maximize2 } from 'lucide-react';
import { useAuth, useFavourites, useToast } from '../hooks/useAuth';
import { formatArea, formatINR, resolveImageUrl } from '../utils/formatters';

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
      showToast(
        added ? 'Added to your favourites.' : 'Removed from your favourites.',
        'success'
      );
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
            onError={(e) => {
              e.currentTarget.src = '/placeholder-property.svg';
              e.currentTarget.alt = 'Property image unavailable';
            }}
          />
        </Link>

        <div className="position-absolute top-0 start-0 end-0 p-3 d-flex justify-content-between align-items-start">
          <div className="d-flex gap-2 flex-wrap">
            <span className="ea-badge-listing">{property.listing_type}</span>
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

        {property.status && property.status !== 'APPROVED' && (
          <span
            className={`position-absolute bottom-0 start-0 m-3 ea-status-pill ${
              property.status === 'PENDING' ? 'ea-status-pending' : 'ea-status-rejected'
            }`}
          >
            {property.status}
          </span>
        )}
      </div>

      <div className="p-3 p-md-4 d-flex flex-column flex-grow-1">
        <div className="d-flex justify-content-between align-items-baseline mb-1">
          <span className="ea-price-tag">
            {formatINR(property.price, property.listing_type)}
          </span>
          {property.furnishing && (
            <small className="text-muted-luxury fw-medium">{property.furnishing}</small>
          )}
        </div>

        <Link to={`/properties/${property.id}`} className="text-decoration-none">
          <h3 className="fw-bold mb-1 text-dark ea-heading-inherit" style={{ fontSize: '1.08rem' }}>
            {property.title}
          </h3>
        </Link>

        <p className="small text-muted-luxury d-flex align-items-center gap-1 mb-3">
          <MapPin size={14} className="text-gold flex-shrink-0" />
          <span className="text-truncate">
            {property.locality}, {property.city}
          </span>
        </p>

        <div className="row g-2 py-2 border-top border-bottom border-light-subtle small text-dark mb-3 mt-auto">
          <div className="col-4 d-flex align-items-center gap-1">
            <BedDouble size={15} className="text-gold" />
            <span>{property.bedrooms ?? 0} Beds</span>
          </div>
          <div className="col-4 d-flex align-items-center gap-1">
            <Bath size={15} className="text-gold" />
            <span>{property.bathrooms ?? 0} Baths</span>
          </div>
          <div className="col-4 d-flex align-items-center gap-1">
            <Maximize2 size={14} className="text-gold" />
            <span className="text-truncate">{formatArea(property.area_sqft)}</span>
          </div>
        </div>

        <Link to={`/properties/${property.id}`} className="btn btn-obsidian w-100 btn-sm py-2">
          View Details
        </Link>
      </div>
    </article>
  );
}
