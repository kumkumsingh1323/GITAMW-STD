import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  ChevronRight,
  Menu,
  X,
  BookOpen,
  CalendarDays,
  Bell,
  Phone,
  ArrowDown,
  Building2,
  Megaphone,
  Trophy,
  Handshake,
  ChartNoAxesCombined,
  UserRound,
  Facebook,
  Instagram,
  Youtube,
  Linkedin,
} from 'lucide-react';
import { useState } from 'react';
import EventsTicker from '../components/EventsTicker';
import './LandingPage.css';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Academics', path: '/academics' },
  { label: 'Contact', path: '/contact' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenu, setMobileMenu] = useState(false);

  const scrollToCampus = () => {
    document.getElementById('campus')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="landing-page">
      <EventsTicker />
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="navbar-brand" onClick={() => navigate('/')}>
            <GraduationCap size={28} color="#F72568" />
            <span className="brand-name">GITMW</span>
          </div>
          <div className={`navbar-links ${mobileMenu ? 'open' : ''}`}>
            {NAV_LINKS.map(({ label, path }) => (
              <Link
                key={label}
                to={path}
                className={`nav-link${location.pathname === path ? ' nav-link-active' : ''}`}
                onClick={() => setMobileMenu(false)}
              >
                {label}
              </Link>
            ))}
          </div>
          <div className="navbar-actions">
            <button className="btn-primary" onClick={() => navigate('/login')}>
              Login Portal <ChevronRight size={16} />
            </button>
            <button className="mobile-menu-btn" onClick={() => setMobileMenu(!mobileMenu)}>
              {mobileMenu ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="hero-glow" aria-hidden="true" />
          <div className="hero-dots hero-dots-top" aria-hidden="true" />
          <div className="hero-dots hero-dots-bottom" aria-hidden="true" />
          <div className="hero-inner">
            <div className="hero-left animate-fade-in">
              <span className="hero-badge"><Megaphone size={19} /> WELCOME TO GITMW DIGITAL CAMPUS</span>
              <h1 className="hero-title">
                <span>Welcome to</span>
                <span><strong>GITMW</strong> Digital</span>
                <span>Campus</span>
              </h1>
              <p className="hero-subtitle">One Platform. Endless Opportunities.</p>
              <div className="hero-features" aria-label="Campus values">
                <div className="hero-feature"><BookOpen size={22} /><span>Learn</span></div>
                <div className="hero-feature"><Trophy size={22} /><span>Achieve</span></div>
                <div className="hero-feature"><Handshake size={22} /><span>Connect</span></div>
                <div className="hero-feature"><ChartNoAxesCombined size={22} /><span>Grow</span></div>
              </div>
              <div className="hero-buttons">
                <button className="btn-primary" onClick={() => navigate('/login')}>
                  <UserRound size={18} /> Login to Portal <ChevronRight size={18} />
                </button>
                <button className="btn-outline" onClick={scrollToCampus}>
                  <Building2 size={18} /> Explore Campus <ArrowDown size={17} />
                </button>
              </div>
            </div>
          </div>

          <aside className="quick-links" aria-label="Quick links">
            <button type="button" onClick={() => navigate('/academics')}>
              <span><BookOpen size={22} /></span>
              <small>Academics</small>
            </button>
            <button type="button" onClick={() => navigate('/events')}>
              <span><CalendarDays size={22} /></span>
              <small>Events</small>
            </button>
            <button type="button" onClick={() => navigate('/campus-life')}>
              <span><Bell size={22} /></span>
              <small>Notices</small>
            </button>
            <button type="button" onClick={() => navigate('/contact')}>
              <span><Phone size={22} /></span>
              <small>Contact</small>
            </button>
          </aside>

          <button type="button" className="scroll-indicator" onClick={scrollToCampus}>
            <span>Scroll Down</span>
            <i><ArrowDown size={18} /></i>
          </button>

          <div className="hero-wave" aria-hidden="true">
            <svg viewBox="0 0 1440 230" preserveAspectRatio="none">
              <path className="wave-light" d="M0,96 C260,176 460,62 720,82 C1020,106 1200,202 1440,92 L1440,230 L0,230 Z" />
              <path className="wave-pink" d="M0,134 C260,208 500,112 760,136 C1040,162 1210,220 1440,126 L1440,230 L0,230 Z" />
            </svg>
          </div>

          <footer className="landing-footer">
            <p>© 2026 Gouthami Institute of Technology and Management for Women. All rights reserved.</p>
            <div className="social-links" aria-label="Social media">
              <a href="https://www.facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook size={17} /></a>
              <a href="https://www.youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube size={17} /></a>
              <a href="https://www.instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={17} /></a>
              <a href="https://www.linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={17} /></a>
            </div>
          </footer>
        </section>

        <section className="campus-section" id="campus">
          <div className="campus-container">
            <div className="section-heading">
              <span>DISCOVER GITMW</span>
              <h2>About Our College</h2>
              <p>Empowering women through quality technical education, innovation, and opportunity.</p>
            </div>

            <div className="campus-grid">
              <article className="campus-card">
                <div className="campus-card-icon"><Building2 size={26} /></div>
                <h3>Academic Programs</h3>
                <p>B.Tech and Diploma programs across engineering disciplines.</p>
                <button type="button" onClick={() => navigate('/academics')}>View Academics <ChevronRight size={16} /></button>
              </article>
              <article className="campus-card">
                <div className="campus-card-icon"><Trophy size={26} /></div>
                <h3>Campus Facilities</h3>
                <p>Modern laboratories, library, sports, NSS and student facilities.</p>
                <button type="button" onClick={() => navigate('/campus-life')}>Explore Campus <ChevronRight size={16} /></button>
              </article>
              <article className="campus-card">
                <div className="campus-card-icon"><Megaphone size={26} /></div>
                <h3>Latest Announcements</h3>
                <p>Stay informed about admissions, placements and campus updates.</p>
                <button type="button" onClick={() => navigate('/campus-life')}>View Updates <ChevronRight size={16} /></button>
              </article>
              <article className="campus-card">
                <div className="campus-card-icon"><CalendarDays size={26} /></div>
                <h3>Upcoming Events</h3>
                <p>Discover workshops, technical festivals and cultural activities.</p>
                <button type="button" onClick={() => navigate('/events')}>See Events <ChevronRight size={16} /></button>
              </article>
            </div>
          </div>
        </section>
      </main>

    </div>
  );
}
