import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  FURNISHING_OPTIONS,
  LISTING_TYPES,
  POPULAR_CITIES,
  PROPERTY_TYPES,
} from '../utils/formatters';

export default function PropertyFilters({ filters, onChange, onReset, onApply }) {
  const handleField = (name, value) => {
    onChange({ ...filters, [name]: value, page: 1 });
  };

  return (
    <aside className="ea-surface p-4">
      <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
        <h6 className="fw-bold mb-0 d-flex align-items-center gap-2">
          <SlidersHorizontal size={17} className="text-gold" />
          Refine Search
        </h6>
        <button
          type="button"
          className="btn btn-link btn-sm text-decoration-none text-muted-luxury p-0 d-flex align-items-center gap-1"
          onClick={onReset}
        >
          <RotateCcw size={13} />
          Reset
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onApply?.();
        }}
        className="d-flex flex-column gap-3"
      >
        <div>
          <label className="form-label small fw-semibold">Search Keyword</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Title, locality, landmark..."
            value={filters.search || ''}
            onChange={(e) => handleField('search', e.target.value)}
          />
        </div>

        <div className="row g-2">
          <div className="col-6">
            <label className="form-label small fw-semibold">Listing</label>
            <select
              className="form-select form-select-sm"
              value={filters.listing_type || ''}
              onChange={(e) => handleField('listing_type', e.target.value)}
            >
              <option value="">All</option>
              {LISTING_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6">
            <label className="form-label small fw-semibold">Type</label>
            <select
              className="form-select form-select-sm"
              value={filters.property_type || ''}
              onChange={(e) => handleField('property_type', e.target.value)}
            >
              <option value="">All Types</option>
              {PROPERTY_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="form-label small fw-semibold">City</label>
          <select
            className="form-select form-select-sm"
            value={filters.city || ''}
            onChange={(e) => handleField('city', e.target.value)}
          >
            <option value="">All Cities</option>
            {POPULAR_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label small fw-semibold">Locality</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="e.g. Jubilee Hills, Indiranagar"
            value={filters.locality || ''}
            onChange={(e) => handleField('locality', e.target.value)}
          />
        </div>

        <div>
          <label className="form-label small fw-semibold">Price Range (₹)</label>
          <div className="row g-2">
            <div className="col-6">
              <input
                type="number"
                min="0"
                className="form-control form-control-sm"
                placeholder="Min ₹"
                value={filters.min_price || ''}
                onChange={(e) => handleField('min_price', e.target.value)}
              />
            </div>
            <div className="col-6">
              <input
                type="number"
                min="0"
                className="form-control form-control-sm"
                placeholder="Max ₹"
                value={filters.max_price || ''}
                onChange={(e) => handleField('max_price', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="row g-2">
          <div className="col-6">
            <label className="form-label small fw-semibold">Min Beds</label>
            <select
              className="form-select form-select-sm"
              value={filters.bedrooms || ''}
              onChange={(e) => handleField('bedrooms', e.target.value)}
            >
              <option value="">Any</option>
              {[1, 2, 3, 4, 5].map((b) => (
                <option key={b} value={b}>
                  {b}+ BHK
                </option>
              ))}
            </select>
          </div>
          <div className="col-6">
            <label className="form-label small fw-semibold">Min Baths</label>
            <select
              className="form-select form-select-sm"
              value={filters.bathrooms || ''}
              onChange={(e) => handleField('bathrooms', e.target.value)}
            >
              <option value="">Any</option>
              {[1, 2, 3, 4].map((b) => (
                <option key={b} value={b}>
                  {b}+ Baths
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="form-label small fw-semibold">Area (sq.ft.)</label>
          <div className="row g-2">
            <div className="col-6">
              <input
                type="number"
                min="0"
                className="form-control form-control-sm"
                placeholder="Min sq.ft."
                value={filters.min_area || ''}
                onChange={(e) => handleField('min_area', e.target.value)}
              />
            </div>
            <div className="col-6">
              <input
                type="number"
                min="0"
                className="form-control form-control-sm"
                placeholder="Max sq.ft."
                value={filters.max_area || ''}
                onChange={(e) => handleField('max_area', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div>
          <label className="form-label small fw-semibold">Furnishing</label>
          <select
            className="form-select form-select-sm"
            value={filters.furnishing || ''}
            onChange={(e) => handleField('furnishing', e.target.value)}
          >
            <option value="">Any Furnishing</option>
            {FURNISHING_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-gold btn-sm w-100 mt-1">
          Apply Filters
        </button>
      </form>
    </aside>
  );
}
