import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building,
  Building2,
  Camera,
  Home,
  Landmark,
  LayoutDashboard,
  LandPlot,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import SEOHead from '../components/SEOHead';
import { propertyService } from '../services/propertyService';
import { POPULAR_CITIES, PROPERTY_TYPES } from '../utils/formatters';

import heroVillaImg from '../assets/images/hero-villa.jpg';
import aptExteriorImg from '../assets/images/apt-exterior.jpg';
import penthouseImg from '../assets/images/penthouse-living.jpg';

const PRICE_RANGES = {
  Buy: [
    { label: 'Any budget', min: '', max: '' },
    { label: 'Up to ₹50 L', min: '', max: '5000000' },
    { label: '₹50 L – ₹1 Cr', min: '5000000', max: '10000000' },
    { label: '₹1 Cr – ₹3 Cr', min: '10000000', max: '30000000' },
    { label: '₹3 Cr+', min: '30000000', max: '' },
  ],
  Rent: [
    { label: 'Any rent', min: '', max: '' },
    { label: 'Up to ₹20,000', min: '', max: '20000' },
    { label: '₹20,000 – ₹50,000', min: '20000', max: '50000' },
    { label: '₹50,000 – ₹1.5 L', min: '50000', max: '150000' },
    { label: '₹1.5 L+', min: '150000', max: '' },
  ],
};

const CATEGORIES = [
  { type: 'Apartment', icon: Building, blurb: 'Flats in gated communities' },
  { type: 'Villa', icon: Home, blurb: 'Private homes with gardens' },
  { type: 'Independent House', icon: Landmark, blurb: 'Standalone houses & duplexes' },
  { type: 'Plot', icon: LandPlot, blurb: 'Land to build your own' },
  { type: 'Commercial', icon: Store, blurb: 'Offices, shops & showrooms' },
];

const WHY = [
  {
    icon: Sparkles,
    title: 'One place to buy and sell',
    desc: 'Search for a home and list your own from the same account. No separate seller portal, no paid plans.',
  },
  {
    icon: Camera,
    title: 'Listing Studio',
    desc: 'A guided four-step upload with a live preview and a listing-strength score, so your property looks its best.',
  },
  {
    icon: MessageSquareText,
    title: 'Enquiries you can track',
    desc: 'Every enquiry has a status. Owners mark them Contacted or Closed, and buyers see the update in their dashboard.',
  },
  {
    icon: ShieldCheck,
    title: 'Moderated marketplace',
    desc: 'Our admin team reviews every new listing before it goes public, and you get a notification the moment yours is approved.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [intent, setIntent] = useState('Buy');
  const [location, setLocation] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [priceRangeIdx, setPriceRangeIdx] = useState('0');
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [totalLive, setTotalLive] = useState(null);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function fetchHome() {
      try {
        const [featuredRes, latestRes, ...typeRes] = await Promise.all([
          propertyService.list({ featured: true, per_page: 3 }),
          propertyService.list({ sort: 'latest', per_page: 6 }),
          ...CATEGORIES.map((c) => propertyService.list({ property_type: c.type, per_page: 1 })),
        ]);
        if (!mounted) return;
        setFeatured(featuredRes.properties || []);
        setLatest(latestRes.properties || []);
        setTotalLive(latestRes.pagination?.total ?? null);
        const counts = {};
        CATEGORIES.forEach((c, i) => {
          counts[c.type] = typeRes[i]?.pagination?.total ?? 0;
        });
        setCategoryCounts(counts);
      } catch {
        // Empty states below cover an offline API
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchHome();
    return () => {
      mounted = false;
    };
  }, []);

  const switchIntent = (next) => {
    setIntent(next);
    setPriceRangeIdx('0');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set('listing_type', intent);
    if (propertyType) params.set('property_type', propertyType);
    if (location.trim()) params.set('search', location.trim());
    const range = PRICE_RANGES[intent]?.[Number(priceRangeIdx)];
    if (range?.min) params.set('min_price', range.min);
    if (range?.max) params.set('max_price', range.max);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <>
      <SEOHead
        title="EstateAura | Real Estate Listings for Sale and Rent"
        description="Search real estate listings for sale, rent, and commercial property with EstateAura."
        canonicalPath="/"
        image={heroVillaImg}
      />

      {/* Hero: split layout */}
      <section className="ea-hero">
        <div className="container ea-hero-content">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="ea-eyebrow mb-3">
                <Sparkles size={14} /> Buy, rent or sell from one account
              </span>
              <h1 className="ea-hero-title mb-3">
                Find Your Perfect Place to <span className="ea-underline">Call Home</span>
              </h1>
              <p className="ea-hero-lead mb-4">
                Search homes, plots and workspaces across India, save the ones you love, and talk to owners
                directly. Ready to sell? List your property from the same place.
              </p>

              <div className="ea-intent mb-3" role="tablist" aria-label="What do you want to do?">
                {['Buy', 'Rent', 'Sell'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={intent === tab}
                    className={intent === tab ? 'active' : ''}
                    onClick={() => switchIntent(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="ea-search-panel p-3">
                {intent === 'Sell' ? (
                  <div className="ea-sell-card p-3 p-md-4">
                    <h2 className="h5 fw-bold mb-2 ea-heading-inherit">List your property in four steps</h2>
                    <ol className="ea-sell-steps mb-3">
                      <li><span>1</span> Choose the type and intent</li>
                      <li><span>2</span> Add location and size</li>
                      <li><span>3</span> Upload photos</li>
                      <li><span>4</span> Set the price and publish</li>
                    </ol>
                    <Link to="/post-property" className="btn btn-gold d-inline-flex align-items-center gap-2">
                      Open Listing Studio <ArrowRight size={16} />
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleSearch} className="row g-2">
                    <div className="col-md-12">
                      <div className="ea-search-field">
                        <label htmlFor="home-location">Location</label>
                        <input
                          id="home-location"
                          type="text"
                          className="form-control"
                          placeholder="City, locality or project"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="col-6 col-md-5">
                      <div className="ea-search-field">
                        <label htmlFor="home-category">Category</label>
                        <select
                          id="home-category"
                          className="form-select"
                          value={propertyType}
                          onChange={(e) => setPropertyType(e.target.value)}
                        >
                          <option value="">All categories</option>
                          {PROPERTY_TYPES.map((pt) => (
                            <option key={pt} value={pt}>{pt}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="col-6 col-md-4">
                      <div className="ea-search-field">
                        <label htmlFor="home-price">Price range</label>
                        <select
                          id="home-price"
                          className="form-select"
                          value={priceRangeIdx}
                          onChange={(e) => setPriceRangeIdx(e.target.value)}
                        >
                          {PRICE_RANGES[intent].map((range, idx) => (
                            <option key={range.label} value={idx}>{range.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="col-md-3 d-grid">
                      <button type="submit" className="btn btn-gold d-inline-flex align-items-center justify-content-center gap-2">
                        <Search size={17} /> Search
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="d-flex flex-wrap gap-2 mt-3 small">
                <span className="text-muted-luxury">Popular:</span>
                {POPULAR_CITIES.map((c) => (
                  <Link key={c} to={`/properties?city=${encodeURIComponent(c)}`} className="ea-chip py-1">
                    {c}
                  </Link>
                ))}
              </div>
            </div>

            <div className="col-lg-6">
              <div className="ea-hero-visual" aria-hidden="true">
                <div className="ea-hero-img-main">
                  <img src={heroVillaImg} alt="" />
                </div>
                <div className="ea-hero-img-small">
                  <img src={penthouseImg} alt="" />
                </div>
                {totalLive !== null && (
                  <div className="ea-float-chip" style={{ top: '1.25rem', left: '1rem' }}>
                    <span className="ea-chip-icon"><Building2 size={18} /></span>
                    <span>
                      <strong>{totalLive}</strong>
                      live listings
                    </span>
                  </div>
                )}
                <div className="ea-float-chip" style={{ right: '1rem', bottom: '1.5rem' }}>
                  <span className="ea-chip-icon"><LayoutDashboard size={18} /></span>
                  <span>
                    <strong>One dashboard</strong>
                    to buy and sell
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by category */}
      <section className="ea-section ea-section-white">
        <div className="container">
          <div className="mb-4">
            <span className="ea-eyebrow">Browse by Category</span>
            <h2 className="ea-section-title">What are you looking for?</h2>
          </div>
          <div className="row g-3">
            {CATEGORIES.map((c) => (
              <div className="col-6 col-md-4 col-lg" key={c.type}>
                <Link to={`/properties?property_type=${encodeURIComponent(c.type)}`} className="ea-category-tile">
                  <span className="ea-category-icon"><c.icon size={22} /></span>
                  <strong>{c.type === 'Independent House' ? 'Houses' : c.type === 'Commercial' ? 'Commercial' : `${c.type}s`}</strong>
                  <span className="small text-muted-luxury">{c.blurb}</span>
                  <span className="ea-category-count">
                    {loading ? '…' : `${categoryCounts[c.type] ?? 0} listed`}
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="ea-section ea-section-cream">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
            <div>
              <span className="ea-eyebrow">Hand-picked</span>
              <h2 className="ea-section-title">Featured Properties</h2>
            </div>
            <Link to="/properties?featured=true" className="btn btn-outline-dark-luxury btn-sm">
              See all featured
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-warning" role="status" />
            </div>
          ) : featured.length === 0 ? (
            <div className="ea-surface p-5 text-center text-muted-luxury">
              No featured properties right now. Check the latest listings below.
            </div>
          ) : (
            <div className="row g-4">
              {featured.map((prop) => (
                <div className="col-lg-4 col-md-6" key={prop.id}>
                  <PropertyCard property={prop} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently added */}
      <section className="ea-section ea-section-white">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
            <div>
              <span className="ea-eyebrow">Just listed</span>
              <h2 className="ea-section-title">Recently Added</h2>
            </div>
            <Link to="/properties" className="btn btn-gold btn-sm">
              Explore all properties
            </Link>
          </div>

          {!loading && latest.length === 0 ? (
            <div className="ea-surface p-5 text-center text-muted-luxury">
              No listings yet. Be the first to <Link to="/post-property" className="text-gold fw-semibold">add a property</Link>.
            </div>
          ) : (
            <div className="row g-4">
              {latest.map((prop) => (
                <div className="col-lg-4 col-md-6" key={prop.id}>
                  <PropertyCard property={prop} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why choose */}
      <section className="ea-section ea-section-muted">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-lg-4">
              <span className="ea-eyebrow">Why Choose EstateAura?</span>
              <h2 className="ea-section-title">Built for people, not for paid ads</h2>
              <p className="ea-section-sub mb-4">
                No premium tiers that push other listings down. Every listing gets the same tools and the same visibility.
              </p>
              <img src={aptExteriorImg} alt="" className="img-fluid rounded-4 d-none d-lg-block" style={{ maxHeight: 240, objectFit: 'cover', width: '100%' }} />
            </div>
            <div className="col-lg-8">
              <div className="row g-3">
                {WHY.map((item) => (
                  <div className="col-md-6" key={item.title}>
                    <div className="ea-feature">
                      <span className="ea-feature-icon"><item.icon size={20} /></span>
                      <h3 className="h6 fw-bold mb-2 ea-heading-inherit">{item.title}</h3>
                      <p className="small text-muted-luxury mb-0">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="ea-section ea-section-white">
        <div className="container">
          <div className="ea-cta d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
            <div>
              <h2 className="h3 fw-bold mb-2 ea-heading-inherit">Have a property to sell or rent out?</h2>
              <p className="mb-0">List it free in a few minutes. Once our team approves it, every buyer and renter on EstateAura can find it.</p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/post-property" className="btn btn-gold px-4">Add Property</Link>
              <Link to="/properties" className="btn btn-light px-4 rounded-pill fw-semibold">Explore Properties</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
