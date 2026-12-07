import { Link } from 'react-router-dom';
import { Award, Building2, CheckCircle2, Globe2 } from 'lucide-react';
import aptExteriorImg from '../assets/images/apt-exterior.jpg';
import SEOHead from '../components/SEOHead';

export default function AboutPage() {
  return (
    <div className="ea-section-cream py-5">
      <SEOHead
        title="About EstateAura | Real Estate Marketplace"
        description="Learn about EstateAura and its real estate marketplace for buyers, tenants, property owners, and advisors."
        canonicalPath="/about"
        image={aptExteriorImg}
      />
      <div className="container">
        <div className="row align-items-center g-5 mb-5">
          <div className="col-lg-6">
            <span className="ea-eyebrow mb-2">About EstateAura</span>
            <h1 className="ea-section-title mb-3">
              Redefining Architectural Real Estate Across India
            </h1>
            <p className="text-dark mb-3" style={{ lineHeight: 1.8 }}>
              EstateAura is a modern full-stack property marketplace engineered for discerning
              buyers, tenants, property owners, and real estate advisors. From coastal villas in
              Visakhapatnam and Jubilee Hills estates in Hyderabad to BKC commercial towers in Mumbai,
              we bring verified elegance to every transaction.
            </p>
            <p className="text-muted-luxury mb-4" style={{ lineHeight: 1.8 }}>
              Every property listed on EstateAura undergoes administrative moderation before public
              release, ensuring transparent pricing in Indian Rupees, authentic photography, and
              direct communication with owners or certified agents.
            </p>
            <div className="d-flex gap-3 flex-wrap">
              <Link to="/properties" className="btn btn-gold">
                Explore Properties
              </Link>
              <Link to="/contact" className="btn btn-outline-dark-luxury">
                Speak With Concierge
              </Link>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="rounded-4 overflow-hidden shadow-lg">
              <img src={aptExteriorImg} alt="" className="w-100" />
            </div>
          </div>
        </div>

        <div className="row g-4">
          {[
            { icon: Building2, value: '6 Metro Hubs', label: 'Hyderabad, Vizag, Vijayawada, Bengaluru, Chennai, Mumbai' },
            { icon: CheckCircle2, value: '100% Moderated', label: 'Admin approval workflow before public listing' },
            { icon: Award, value: 'Role-Based Portal', label: 'Dedicated User, Agent & Admin dashboards' },
            { icon: Globe2, value: 'Transparent INR', label: 'Clear Indian Rupee pricing & verified specs' },
          ].map((stat) => (
            <div className="col-md-6 col-lg-3" key={stat.value}>
              <div className="ea-stat-card h-100">
                <stat.icon size={26} className="text-gold mb-2" />
                <h2 className="h5 fw-bold mb-1 ea-heading-inherit">{stat.value}</h2>
                <small className="text-muted-luxury">{stat.label}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
