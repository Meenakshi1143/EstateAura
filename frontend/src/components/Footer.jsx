import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="ea-footer pt-5 pb-4 mt-auto">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
          <div className="col-lg-4 col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="ea-brand-monogram">E</span>
              <span
                className="text-white fw-bold"
                style={{ fontFamily: 'var(--ea-font-display)', fontSize: '1.6rem' }}
              >
                Estate<span className="text-gold">Aura</span>
              </span>
            </div>
            <p className="small mb-3" style={{ lineHeight: 1.7 }}>
              India&apos;s curated luxury real estate marketplace connecting discerning homebuyers,
              investors, verified agents, and property owners across premier metropolitan corridors.
            </p>
            <div className="d-inline-flex align-items-center gap-2 text-gold small fw-semibold">
              <ShieldCheck size={16} />
              <span>Admin-Verified Listings &amp; Transparent Pricing</span>
            </div>
          </div>

          <div className="col-lg-2 col-md-6">
            <h2 className="h6 ea-heading-inherit text-white text-uppercase small fw-bold mb-3" style={{ letterSpacing: '0.1em' }}>
              Explore
            </h2>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li><Link to="/properties?listing_type=Buy">Buy Properties</Link></li>
              <li><Link to="/properties?listing_type=Rent">Rent Properties</Link></li>
              <li><Link to="/properties?property_type=Commercial">Commercial Spaces</Link></li>
              <li><Link to="/post-property">Post a Property</Link></li>
              <li><Link to="/about">About EstateAura</Link></li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h2 className="h6 ea-heading-inherit text-white text-uppercase small fw-bold mb-3" style={{ letterSpacing: '0.1em' }}>
              Premier Cities
            </h2>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li><Link to="/properties?city=Hyderabad">Properties in Hyderabad</Link></li>
              <li><Link to="/properties?city=Visakhapatnam">Properties in Visakhapatnam</Link></li>
              <li><Link to="/properties?city=Vijayawada">Properties in Vijayawada</Link></li>
              <li><Link to="/properties?city=Bengaluru">Properties in Bengaluru</Link></li>
              <li><Link to="/properties?city=Chennai">Properties in Chennai</Link></li>
              <li><Link to="/properties?city=Mumbai">Properties in Mumbai</Link></li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h2 className="h6 ea-heading-inherit text-white text-uppercase small fw-bold mb-3" style={{ letterSpacing: '0.1em' }}>
              Concierge Desk
            </h2>
            <ul className="list-unstyled small d-flex flex-column gap-2">
              <li className="d-flex align-items-start gap-2">
                <MapPin size={16} className="text-gold flex-shrink-0 mt-1" />
                <span>Road No. 45, Jubilee Hills, Hyderabad, Telangana 500033</span>
              </li>
              <li className="d-flex align-items-center gap-2">
                <Phone size={15} className="text-gold flex-shrink-0" />
                <span>+91 40 4890 2200</span>
              </li>
              <li className="d-flex align-items-center gap-2">
                <Mail size={15} className="text-gold flex-shrink-0" />
                <span>concierge@estateaura.in</span>
              </li>
              <li className="mt-2">
                <Link to="/contact" className="btn btn-outline-gold btn-sm">
                  Contact Concierge
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="d-flex flex-column flex-md-row justify-content-between align-items-center pt-3 small text-secondary">
          <span>&copy; {new Date().getFullYear()} EstateAura Luxury Real Estate Pvt. Ltd. All rights reserved.</span>
          <div className="d-flex gap-3 mt-2 mt-md-0">
            <Link to="/about">Privacy &amp; Trust</Link>
            <Link to="/contact">Support</Link>
            <Link to="/register">Become an Agent</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
