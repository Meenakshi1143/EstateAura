import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Building } from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import PropertyFilters from '../components/PropertyFilters';
import { propertyService } from '../services/propertyService';
import SEOHead from '../components/SEOHead';
import heroVillaImg from '../assets/images/hero-villa.jpg';

const EMPTY_FILTERS = {
  search: '',
  city: '',
  locality: '',
  listing_type: '',
  property_type: '',
  min_price: '',
  max_price: '',
  bedrooms: '',
  bathrooms: '',
  min_area: '',
  max_area: '',
  furnishing: '',
  featured: '',
  sort: 'latest',
  page: 1,
};

export default function PropertyListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => ({
    ...EMPTY_FILTERS,
    search: searchParams.get('search') || '',
    city: searchParams.get('city') || '',
    locality: searchParams.get('locality') || '',
    listing_type: searchParams.get('listing_type') || '',
    property_type: searchParams.get('property_type') || '',
    min_price: searchParams.get('min_price') || '',
    max_price: searchParams.get('max_price') || '',
    bedrooms: searchParams.get('bedrooms') || '',
    bathrooms: searchParams.get('bathrooms') || '',
    min_area: searchParams.get('min_area') || '',
    max_area: searchParams.get('max_area') || '',
    furnishing: searchParams.get('furnishing') || '',
    featured: searchParams.get('featured') || '',
    sort: searchParams.get('sort') || 'latest',
    page: Number(searchParams.get('page')) || 1,
  }));

  const [properties, setProperties] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, per_page: 9 });
  const [loading, setLoading] = useState(true);

  // Sync URL query params when navigating via navbar Buy/Rent/Commercial links
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      search: searchParams.get('search') || '',
      city: searchParams.get('city') || '',
      locality: searchParams.get('locality') || '',
      listing_type: searchParams.get('listing_type') || '',
      property_type: searchParams.get('property_type') || '',
      min_price: searchParams.get('min_price') || '',
      max_price: searchParams.get('max_price') || '',
      bedrooms: searchParams.get('bedrooms') || '',
      bathrooms: searchParams.get('bathrooms') || '',
      min_area: searchParams.get('min_area') || '',
      max_area: searchParams.get('max_area') || '',
      furnishing: searchParams.get('furnishing') || '',
      featured: searchParams.get('featured') || '',
      sort: searchParams.get('sort') || 'latest',
      page: Number(searchParams.get('page')) || 1,
    }));
  }, [searchParams]);

  const fetchProperties = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const res = await propertyService.list({ ...activeFilters, per_page: 9 });
      setProperties(res.properties || []);
      setPagination(res.pagination || { total: 0, page: 1, pages: 1, per_page: 9 });
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProperties(filters);
  }, [filters, fetchProperties]);

  const syncUrlParams = (nextFilters) => {
    const params = new URLSearchParams();
    Object.entries(nextFilters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined && !(k === 'page' && Number(v) === 1) && !(k === 'sort' && v === 'latest')) {
        params.set(k, String(v));
      }
    });
    setSearchParams(params);
  };

  const handleFilterChange = (nextFilters) => {
    setFilters(nextFilters);
    syncUrlParams(nextFilters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setSearchParams({});
  };

  const handlePageChange = (newPage) => {
    const next = { ...filters, page: newPage };
    setFilters(next);
    syncUrlParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const headingTitle = filters.property_type === 'Commercial'
    ? 'Commercial Real Estate'
    : filters.listing_type === 'Buy'
      ? 'Properties for Sale'
      : filters.listing_type === 'Rent'
        ? 'Properties for Rent'
        : 'All Curated Properties';
  const hasSearchVariants = searchParams.toString().length > 0;

  return (
    <div className="ea-section-cream py-5 min-vh-100">
      <SEOHead
        title="Property Listings | EstateAura"
        description="Browse EstateAura property listings for sale, rent, and commercial use."
        canonicalPath="/properties"
        image={heroVillaImg}
        noIndex={hasSearchVariants}
      />
      <div className="container">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
          <div>
            <span className="ea-eyebrow">EstateAura Portfolio</span>
            <h1 className="ea-section-title mb-1">{headingTitle}</h1>
            <p className="text-muted-luxury small mb-0">
              Showing {properties.length} of {pagination.total} verified properties
              {filters.city ? ` in ${filters.city}` : ''}
            </p>
          </div>

          <div className="d-flex align-items-center gap-2">
            <ArrowUpDown size={16} className="text-gold" />
            <select
              className="form-select form-select-sm"
              style={{ width: '210px' }}
              value={filters.sort}
              onChange={(e) => handleFilterChange({ ...filters, sort: e.target.value, page: 1 })}
              aria-label="Sort properties"
            >
              <option value="latest">Sort: Latest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="row g-4">
          <div className="col-lg-3">
            <PropertyFilters
              filters={filters}
              onChange={handleFilterChange}
              onReset={handleReset}
              onApply={() => fetchProperties(filters)}
            />
          </div>

          <div className="col-lg-9">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-warning" role="status" />
              </div>
            ) : properties.length === 0 ? (
              <div className="ea-surface p-5 text-center">
                <Building size={42} className="text-gold mb-3" />
                <h2 className="h4 fw-bold ea-heading-inherit">No Matching Properties Found</h2>
                <p className="text-muted-luxury small mb-3">
                  Try widening your price range, city, or bedroom filters to discover more listings.
                </p>
                <button type="button" className="btn btn-gold btn-sm" onClick={handleReset}>
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <h2 className="visually-hidden">Available properties</h2>
                <div className="row g-4">
                  {properties.map((prop) => (
                    <div className="col-md-6 col-xl-4" key={prop.id}>
                      <PropertyCard property={prop} />
                    </div>
                  ))}
                </div>

                {pagination.pages > 1 && (
                  <nav aria-label="Property pagination" className="mt-5 d-flex justify-content-center">
                    <ul className="pagination">
                      <li className={`page-item ${pagination.page <= 1 ? 'disabled' : ''}`}>
                        <button
                          type="button"
                          className="page-link text-dark"
                          onClick={() => handlePageChange(pagination.page - 1)}
                        >
                          Previous
                        </button>
                      </li>
                      {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                        <li key={p} className={`page-item ${p === pagination.page ? 'active' : ''}`}>
                          <button
                            type="button"
                            className="page-link"
                            style={
                              p === pagination.page
                                ? { backgroundColor: 'var(--ea-ink)', borderColor: 'var(--ea-gold)', color: 'var(--ea-gold)' }
                                : { color: 'var(--ea-ink)' }
                            }
                            onClick={() => handlePageChange(p)}
                          >
                            {p}
                          </button>
                        </li>
                      ))}
                      <li className={`page-item ${pagination.page >= pagination.pages ? 'disabled' : ''}`}>
                        <button
                          type="button"
                          className="page-link text-dark"
                          onClick={() => handlePageChange(pagination.page + 1)}
                        >
                          Next
                        </button>
                      </li>
                    </ul>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
