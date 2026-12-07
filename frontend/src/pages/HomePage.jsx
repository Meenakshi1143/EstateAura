import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Building2,
  CheckCircle2,
  Compass,
  KeyRound,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import PropertyCard from '../components/PropertyCard';
import SEOHead from '../components/SEOHead';
import { propertyService } from '../services/propertyService';
import { PROPERTY_TYPES } from '../utils/formatters';

import heroVillaImg from '../assets/images/hero-villa.jpg';
import aptExteriorImg from '../assets/images/apt-exterior.jpg';
import penthouseImg from '../assets/images/penthouse-living.jpg';
import commercialImg from '../assets/images/commercial-tower.jpg';
import seaViewImg from '../assets/images/sea-view-villa.jpg';
import luxuryBedroomImg from '../assets/images/luxury-bedroom.jpg';

const CITY_SHOWCASE = [
  { name: 'Hyderabad', tagline: 'Jubilee Hills & Financial District', image: aptExteriorImg },
  { name: 'Visakhapatnam', tagline: 'Rushikonda & Beach Road Estates', image: seaViewImg },
  { name: 'Vijayawada', tagline: 'Benz Circle & Amaravati Corridor', image: heroVillaImg },
  { name: 'Bengaluru', tagline: 'Indiranagar, Sadashivanagar & Whitefield', image: penthouseImg },
  { name: 'Chennai', tagline: 'Boat Club Road & ECR Villas', image: luxuryBedroomImg },
  { name: 'Mumbai', tagline: 'Worli Sea Face, Bandra & BKC', image: commercialImg },
];

const PRICE_RANGES = {
  Buy: [
    { label: 'Any Budget', min: '', max: '' },
    { label: 'Up to ₹1 Cr', min: '', max: '10000000' },
    { label: '₹1 Cr – ₹3 Cr', min: '10000000', max: '30000000' },
    { label: '₹3 Cr – ₹7 Cr', min: '30000000', max: '70000000' },
    { label: '₹7 Cr+', min: '70000000', max: '' },
  ],
  Rent: [
    { label: 'Any Monthly Rent', min: '', max: '' },
    { label: 'Up to ₹50,000', min: '', max: '50000' },
    { label: '₹50,000 – ₹1.5 L', min: '50000', max: '150000' },
    { label: '₹1.5 L – ₹3 L', min: '150000', max: '300000' },
    { label: '₹3 L+', min: '300000', max: '' },
  ],
  Commercial: [
    { label: 'Any Budget', min: '', max: '' },
    { label: 'Up to ₹2 Cr', min: '', max: '20000000' },
    { label: '₹2 Cr – ₹10 Cr', min: '20000000', max: '100000000' },
    { label: '₹10 Cr+', min: '100000000', max: '' },
  ],
};

const TESTIMONIALS = [
  {
    quote:
      'EstateAura made acquiring our Jubilee Hills villa effortless. Every document and inspection was verified before our first visit.',
    author: 'Raghavendra & Ananya Rao',
    city: 'Hyderabad',
  },
  {
    quote:
      'As a luxury real estate advisor in Bengaluru, the Agent Dashboard lets my team track enquiries and manage listings with clarity.',
    author: 'Vikramaditya Nair',
    city: 'Bengaluru',
  },
  {
    quote:
      'Finding a Grade-A commercial floor in BKC used to take months. EstateAura connected us directly with verified owners in days.',
    author: 'Meera Deshmukh',
    city: 'Mumbai',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Buy');
  const [query, setQuery] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [priceRangeIdx, setPriceRangeIdx] = useState('0');
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function fetchHomeProperties() {
      try {
        const [featuredRes, latestRes] = await Promise.all([
          propertyService.list({ featured: true, per_page: 3 }),
          propertyService.list({ sort: 'latest', per_page: 6 }),
        ]);
        if (mounted) {
          setFeatured(featuredRes.properties || []);
          setLatest(latestRes.properties || []);
        }
      } catch {
        // Handled cleanly with empty state if backend is offline
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchHomeProperties();
    return () => {
      mounted = false;
    };
  }, []);

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    setPriceRangeIdx('0');
    if (tab === 'Commercial') {
      setPropertyType('Commercial');
    } else if (propertyType === 'Commercial') {
      setPropertyType('');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (activeTab === 'Commercial') {
      params.set('property_type', 'Commercial');
    } else {
      params.set('listing_type', activeTab);
      if (propertyType) params.set('property_type', propertyType);
    }
    if (query.trim()) params.set('search', query.trim());

    const range = PRICE_RANGES[activeTab]?.[Number(priceRangeIdx)];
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
      {/* Hero Banner */}
      <section className="ea-hero" style={{ backgroundImage: `url(${heroVillaImg})` }}>
        <div className="container ea-hero-content">
          <div className="row justify-content-center text-center mb-4">
            <div className="col-lg-9">
              <span className="ea-eyebrow mb-3">Curated Indian Luxury Real Estate</span>
              <h1 className="ea-hero-title text-white mb-3">Find Your Dream Property</h1>
              <p className="lead text-white-50 mx-auto" style={{ maxWidth: '660px' }}>
                Explore architect-designed residences, coastal villas, and Grade-A commercial landmarks
                across Hyderabad, Visakhapatnam, Vijayawada, Bengaluru, Chennai, and Mumbai.
              </p>
            </div>
          </div>

          {/* Search Panel */}
          <div className="row justify-content-center">
            <div className="col-lg-10">
              <div className="ea-search-panel p-3 p-md-4">
                <div className="d-flex gap-2 border-bottom mb-3">
                  {['Buy', 'Rent', 'Commercial'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      className={`ea-search-tab ${activeTab === tab ? 'active' : ''}`}
                      onClick={() => handleTabSwitch(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSearch} className="row g-2 align-items-end">
                  <div className="col-lg-5 col-md-12">
                    <label className="form-label small fw-semibold text-muted-luxury mb-1">
                      City, Locality, or Property Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search Jubilee Hills, Mumbai, Beach Road..."
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>

                  <div className="col-lg-3 col-md-6">
                    <label className="form-label small fw-semibold text-muted-luxury mb-1">
                      Property Type
                    </label>
                    <select
                      className="form-select"
                      value={activeTab === 'Commercial' ? 'Commercial' : propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
                      disabled={activeTab === 'Commercial'}
                    >
                      <option value="">All Property Types</option>
                      {PROPERTY_TYPES.map((pt) => (
                        <option key={pt} value={pt}>
                          {pt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-lg-2 col-md-6">
                    <label className="form-label small fw-semibold text-muted-luxury mb-1">
                      Budget
                    </label>
                    <select
                      className="form-select"
                      value={priceRangeIdx}
                      onChange={(e) => setPriceRangeIdx(e.target.value)}
                    >
                      {PRICE_RANGES[activeTab].map((range, idx) => (
                        <option key={range.label} value={idx}>
                          {range.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-lg-2 col-md-12 d-grid">
                    <button
                      type="submit"
                      className="btn btn-gold py-2 d-inline-flex align-items-center justify-content-center gap-2"
                    >
                      <Search size={17} />
                      <span>Search</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      <section className="ea-section ea-section-white">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
            <div>
              <span className="ea-eyebrow">Signature Collection</span>
              <h2 className="ea-section-title">Featured Properties</h2>
              <div className="ea-divider-gold" />
            </div>
            <Link to="/properties?featured=true" className="btn btn-outline-dark-luxury btn-sm">
              Explore All Featured
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-warning" role="status" />
            </div>
          ) : featured.length === 0 ? (
            <div className="ea-surface p-5 text-center text-muted-luxury">
              No featured properties available right now. Start the Flask backend and seed database to view curated listings.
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

      {/* Popular Cities */}
      <section className="ea-section ea-section-cream">
        <div className="container">
          <div className="text-center mb-5">
            <span className="ea-eyebrow">Destinations of Distinction</span>
            <h2 className="ea-section-title">Popular Cities</h2>
            <div className="ea-divider-gold mx-auto" />
          </div>

          <div className="row g-4">
            {CITY_SHOWCASE.map((city) => (
              <div className="col-lg-4 col-md-6" key={city.name}>
                <Link
                  to={`/properties?city=${encodeURIComponent(city.name)}`}
                  className="ea-city-card text-decoration-none"
                >
                  <img src={city.image} alt="" />
                  <div className="ea-city-overlay">
                    <h3 className="h4 fw-bold mb-1 text-white ea-heading-inherit">{city.name}</h3>
                    <small className="text-gold">{city.tagline}</small>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
       
      {/* Latest Properties */}
      <section className="ea-section ea-section-white">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4 gap-3">
            <div>
              <span className="ea-eyebrow">Fresh on the Market</span>
              <h2 className="ea-section-title">Latest Properties</h2>
              <div className="ea-divider-gold" />
            </div>
            <Link to="/properties" className="btn btn-gold btn-sm">
              View All Properties
            </Link>
          </div>

          {!loading && latest.length > 0 && (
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

      {/* Why Choose EstateAura */}
      <section className="ea-section ea-section-dark">
        <div className="container">
          <div className="text-center mb-5">
            <span className="ea-eyebrow">The EstateAura Standard</span>
            <h2 className="ea-section-title text-white">Why Choose EstateAura</h2>
            <div className="ea-divider-gold mx-auto" />
          </div>

          <div className="row g-4">
            {[
              {
                icon: ShieldCheck,
                title: '100% Admin-Moderated Listings',
                desc: 'Every submitted property goes through strict quality and ownership moderation before going live.',
              },
              {
                icon: Award,
                title: 'Curated Luxury Portfolio',
                desc: 'Handpicked apartments, sea-view villas, plots, and commercial towers across India’s fastest-growing cities.',
              },
              {
                icon: Building2,
                title: 'Direct Owner & Certified Agents',
                desc: 'Connect transparently with property owners or RERA-aware advisors without hidden surprises.',
              },
              {
                icon: Sparkles,
                title: 'Unified Seller & Buyer Dashboards',
                desc: 'Save favourites, submit enquiries, publish listings, and track responses in real time.',
              },
            ].map((item) => (
              <div className="col-lg-3 col-md-6" key={item.title}>
                <div className="p-4 rounded-3 h-100 border border-secondary border-opacity-25 bg-dark bg-opacity-50">
                  <item.icon size={32} className="text-gold mb-3" />
                  <h3 className="h5 text-white fw-bold mb-2 ea-heading-inherit">{item.title}</h3>
                  <p className="small text-white-50 mb-0">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="ea-section ea-section-cream">
        <div className="container">
          <div className="text-center mb-5">
            <span className="ea-eyebrow">Seamless Journey</span>
            <h2 className="ea-section-title">How It Works</h2>
            <div className="ea-divider-gold mx-auto" />
          </div>

          <div className="row g-4">
            {[
              {
                step: '01',
                icon: Compass,
                title: 'Discover & Filter',
                desc: 'Search across cities, localities, BHK configurations, furnishing levels, and INR budgets.',
              },
              {
                step: '02',
                icon: CheckCircle2,
                title: 'Shortlist & Enquire',
                desc: 'Inspect high-resolution galleries, save favourites, and message owners or agents directly.',
              },
              {
                step: '03',
                icon: KeyRound,
                title: 'List or Close with Confidence',
                desc: 'Submit your own property for admin approval or finalize site visits from your dashboard.',
              },
            ].map((step) => (
              <div className="col-md-4" key={step.step}>
                <div className="ea-surface p-4 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span
                      className="fw-bold text-gold"
                      style={{ fontFamily: 'var(--ea-font-display)', fontSize: '2.2rem' }}
                    >
                      {step.step}
                    </span>
                    <step.icon size={28} className="text-dark" />
                  </div>
                  <h3 className="h5 fw-bold mb-2 ea-heading-inherit">{step.title}</h3>
                  <p className="small text-muted-luxury mb-0">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="ea-section ea-section-white">
        <div className="container">
          <div className="text-center mb-5">
            <span className="ea-eyebrow">Client Perspectives</span>
            <h2 className="ea-section-title">Trusted by Discerning Clients</h2>
            <div className="ea-divider-gold mx-auto" />
          </div>

          <div className="row g-4">
            {TESTIMONIALS.map((t) => (
              <div className="col-lg-4" key={t.author}>
                <div className="ea-surface p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex gap-1 text-gold mb-3">
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} size={16} fill="currentColor" />
                      ))}
                    </div>
                    <p className="fst-italic text-dark mb-4">&ldquo;{t.quote}&rdquo;</p>
                  </div>
                  <div className="border-top pt-3">
                    <strong className="d-block">{t.author}</strong>
                    <small className="text-muted-luxury">{t.city}</small>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
