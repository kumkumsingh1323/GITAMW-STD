import { useState } from 'react';
import PublicNavbar from '../../components/PublicNavbar';
import { MapPin, Phone, Mail, Globe, Send, CheckCircle, Facebook, Youtube, ExternalLink } from 'lucide-react';
import './Contact.css';

const contactDetails = [
  {
    icon: MapPin,
    title: 'Address',
    color: '#F72568',
    lines: [
      'Gouthami Institute of Technology &',
      'Management for Women (GITAMW)',
      'Beside R.T.C Bus Depot, Yerraguntla Road,',
      'Proddatur — 516360,',
      'YSR Kadapa District, Andhra Pradesh, India',
    ],
  },
  {
    icon: Phone,
    title: 'Phone',
    color: '#7c3aed',
    lines: ['08564-253388'],
    link: 'tel:08564253388',
  },
  {
    icon: Mail,
    title: 'Email',
    color: '#0ea5e9',
    lines: ['principal@gitamw.ac.in'],
    link: 'mailto:principal@gitamw.ac.in',
  },
  {
    icon: Globe,
    title: 'Official Website',
    color: '#22c55e',
    lines: ['www.gitamw.ac.in'],
    link: 'https://www.gitamw.ac.in',
    external: true,
  },
];

const quickLinks = [
  { label: 'Admission Process & Guidelines', href: 'https://www.gitamw.ac.in/admission-process-guidelines/' },
  { label: 'Fee Structure', href: 'https://www.gitamw.ac.in/admission-fee-structure/' },
  { label: 'Mandatory Disclosure', href: 'https://www.gitamw.ac.in/mandatory/' },
  { label: 'NAAC Accreditation', href: 'https://www.gitamw.ac.in/naac-accreditation-status/' },
  { label: 'AICTE Approvals', href: 'https://www.gitamw.ac.in/aicte-approvals/' },
  { label: 'JNTUA Affiliation Orders', href: 'https://www.gitamw.ac.in/jntua-affiliation-orders/' },
  { label: 'Placement Cell', href: 'https://www.gitamw.ac.in/placement-cell/' },
  { label: 'Grievance Redressal', href: 'https://www.gitamw.ac.in/grievance-redressal/' },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const handleSubmit = e => {
    e.preventDefault();
    if (form.name && form.email && form.message) {
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 4000);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    }
  };

  return (
    <div className="contact-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="page-hero contact-hero">
        <div className="page-hero-inner">
          <span className="page-hero-badge">CONTACT US</span>
          <h1 className="page-hero-title">
            Get in Touch with <span className="text-primary">GITAMW</span>
          </h1>
          <p className="page-hero-subtitle">We're here to help. Reach out for admissions, queries, or any information.</p>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="contact-section">
        <div className="contact-container">
          <div className="contact-info-grid">
            {contactDetails.map((c, i) => (
              <div key={i} className="contact-info-card">
                <div className="contact-info-icon" style={{ background: `${c.color}15`, color: c.color }}>
                  <c.icon size={22} />
                </div>
                <div>
                  <div className="ci-title">{c.title}</div>
                  {c.link ? (
                    <a href={c.link} target={c.external ? '_blank' : undefined} rel={c.external ? 'noreferrer' : undefined} className="ci-link" style={{ color: c.color }}>
                      {c.lines.join(' ')}
                      {c.external && <ExternalLink size={12} style={{ marginLeft: 4 }} />}
                    </a>
                  ) : (
                    c.lines.map((line, j) => <p key={j} className="ci-line">{line}</p>)
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Map + Form */}
      <section className="contact-section contact-main" style={{ background: 'var(--color-bg-secondary)' }}>
        <div className="contact-container">
          <div className="contact-main-grid">

            {/* Google Map */}
            <div className="map-wrap">
              <div className="section-tag" style={{ marginBottom: '1rem' }}>FIND US</div>
              <h2 className="section-title" style={{ marginBottom: '1.25rem' }}>Our Location</h2>
              <div className="map-container">
                <iframe
                  title="GITAMW Location"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3839.162827654928!2d78.54921407500898!3d14.743014985889742!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bb5ae40ef0c0001%3A0x7bcde2f8e39e11b9!2sGouthami%20Institute%20of%20Technology%20%26%20Management%20for%20Women!5e0!3m2!1sen!2sin!4v1709000000000!5m2!1sen!2sin"
                  allowFullScreen=""
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="map-address">
                <MapPin size={16} color="#F72568" />
                <span>Beside R.T.C Bus Depot, Yerraguntla Road, Proddatur — 516360, Andhra Pradesh</span>
              </div>
            </div>

            {/* Contact Form */}
            <div className="form-wrap">
              <div className="section-tag" style={{ marginBottom: '1rem' }}>WRITE TO US</div>
              <h2 className="section-title" style={{ marginBottom: '1.25rem' }}>Send us a Message</h2>

              {submitted && (
                <div className="form-success">
                  <CheckCircle size={20} />
                  Message sent successfully! We'll get back to you soon.
                </div>
              )}

              <form onSubmit={handleSubmit} className="contact-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="cf-name">Full Name *</label>
                    <input id="cf-name" name="name" type="text" value={form.name} onChange={handleChange} placeholder="Your full name" required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="cf-email">Email Address *</label>
                    <input id="cf-email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="your@email.com" required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="cf-phone">Phone Number</label>
                    <input id="cf-phone" name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="+91 XXXXX XXXXX" />
                  </div>
                  <div className="form-group">
                    <label htmlFor="cf-subject">Subject</label>
                    <select id="cf-subject" name="subject" value={form.subject} onChange={handleChange}>
                      <option value="">Select subject</option>
                      <option value="Admissions">Admissions Enquiry</option>
                      <option value="Academics">Academic Information</option>
                      <option value="Placements">Placements</option>
                      <option value="Hostel">Hostel Facility</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="cf-message">Message *</label>
                  <textarea id="cf-message" name="message" rows={5} value={form.message} onChange={handleChange} placeholder="Write your message here..." required />
                </div>
                <button type="submit" className="form-submit-btn">
                  <Send size={16} /> Send Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Links & Social */}
      <section className="contact-section">
        <div className="contact-container">
          <div className="contact-bottom-grid">
            <div>
              <div className="section-tag" style={{ marginBottom: '1rem' }}>QUICK LINKS</div>
              <h2 className="section-title" style={{ marginBottom: '1.25rem' }}>Important Links</h2>
              <div className="quick-links-list">
                {quickLinks.map((link, i) => (
                  <a key={i} href={link.href} target="_blank" rel="noreferrer" className="quick-link-item">
                    <ExternalLink size={14} />
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
            <div>
              <div className="section-tag" style={{ marginBottom: '1rem' }}>FOLLOW US</div>
              <h2 className="section-title" style={{ marginBottom: '1.25rem' }}>Social Media</h2>
              <div className="social-links">
                <a href="https://www.youtube.com/@Gouthami_Womens_College" target="_blank" rel="noreferrer" className="social-link youtube">
                  <Youtube size={22} />
                  <div>
                    <div className="social-name">YouTube</div>
                    <div className="social-handle">@Gouthami_Womens_College</div>
                  </div>
                </a>
                <a href="https://www.gitamw.ac.in" target="_blank" rel="noreferrer" className="social-link web">
                  <Globe size={22} />
                  <div>
                    <div className="social-name">Official Website</div>
                    <div className="social-handle">www.gitamw.ac.in</div>
                  </div>
                </a>
                <a href="mailto:principal@gitamw.ac.in" className="social-link email">
                  <Mail size={22} />
                  <div>
                    <div className="social-name">Email Us</div>
                    <div className="social-handle">principal@gitamw.ac.in</div>
                  </div>
                </a>
                <a href="tel:08564253388" className="social-link phone-link">
                  <Phone size={22} />
                  <div>
                    <div className="social-name">Call Us</div>
                    <div className="social-handle">08564-253388</div>
                  </div>
                </a>
              </div>

              <div className="contact-info-box">
                <h3>EAMCET Code</h3>
                <div className="eamcet-code">GTMW</div>
                <p>Use this code when applying through EAMCET counseling for Andhra Pradesh.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <p>© 2026 Gouthami Institute of Technology and Management for Women. All rights reserved. | <a href="https://www.gitamw.ac.in" target="_blank" rel="noreferrer">www.gitamw.ac.in</a></p>
      </footer>
    </div>
  );
}
