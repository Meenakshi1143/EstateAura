import { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { contactService } from '../services/marketplaceService';
import { useToast } from '../hooks/useAuth';
import SEOHead from '../components/SEOHead';
import aptExteriorImg from '../assets/images/apt-exterior.jpg';

export default function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await contactService.submit(form);
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      showToast('Thank you! Your message has been saved and routed to our concierge team.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to send message right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ea-section-cream py-5">
      <SEOHead
        title="Contact EstateAura | Property Enquiries"
        description="Contact EstateAura about property listings, enquiries, or support."
        canonicalPath="/contact"
        image={aptExteriorImg}
      />
      <div className="container">
        <div className="text-center mb-5">
          <span className="ea-eyebrow">Private Client Concierge</span>
          <h1 className="ea-section-title">Contact EstateAura</h1>
          <div className="ea-divider-gold mx-auto mb-3" />
          <p className="text-muted-luxury mx-auto" style={{ maxWidth: '620px' }}>
            Have questions about acquiring a residence, onboarding as an agent, or scheduling a
            private tour? Reach out to our advisory desk.
          </p>
        </div>

        <div className="row g-4">
          <div className="col-lg-5">
            <div className="ea-section-dark p-4 p-md-5 rounded-3 h-100">
              <h2 className="h3 text-white fw-bold mb-4 ea-heading-inherit">Advisory Offices</h2>

              <div className="d-flex flex-column gap-4">
                <div className="d-flex gap-3">
                  <MapPin size={22} className="text-gold flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="h6 text-white fw-bold mb-1 ea-heading-inherit">Flagship Headquarters</h3>
                    <p className="small text-white-50 mb-0">
                      Level 8, Aura Corporate Crest, Road No. 45, Jubilee Hills, Hyderabad 500033
                    </p>
                  </div>
                </div>

                <div className="d-flex gap-3">
                  <Phone size={22} className="text-gold flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="h6 text-white fw-bold mb-1 ea-heading-inherit">Telephone</h3>
                    <p className="small text-white-50 mb-0">+91 40 4890 2200 / +91 98490 11223</p>
                  </div>
                </div>

                <div className="d-flex gap-3">
                  <Mail size={22} className="text-gold flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="h6 text-white fw-bold mb-1 ea-heading-inherit">Email</h3>
                    <p className="small text-white-50 mb-0">concierge@estateaura.in</p>
                  </div>
                </div>

                <div className="d-flex gap-3">
                  <Clock size={22} className="text-gold flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="h6 text-white fw-bold mb-1 ea-heading-inherit">Concierge Hours</h3>
                    <p className="small text-white-50 mb-0">Monday – Sunday: 9:30 AM – 7:30 PM IST</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="ea-surface p-4 p-md-5">
              <h2 className="h4 fw-bold mb-3 ea-heading-inherit">Send Us a Message</h2>
              {submitted && (
                <div className="alert alert-success">
                  Your message has been received and stored in our concierge queue.
                </div>
              )}

              <form onSubmit={handleSubmit} className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Phone Number *</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Subject *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Property viewing, partnership, support..."
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Message *</label>
                  <textarea
                    rows="5"
                    className="form-control"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12">
                  <button
                    type="submit"
                    className="btn btn-gold px-4 d-inline-flex align-items-center gap-2"
                    disabled={submitting}
                  >
                    <Send size={16} />
                    <span>{submitting ? 'Sending...' : 'Submit Message'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
