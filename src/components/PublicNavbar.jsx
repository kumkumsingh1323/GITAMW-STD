import { useNavigate, Link, useLocation } from 'react-router-dom';
import { GraduationCap, ChevronRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import '../pages/LandingPage.css';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Academics', path: '/academics' },
  { label: 'Campus Life', path: '/campus-life' },
  { label: 'Events', path: '/events' },
  { label: 'Contact', path: '/contact' },
];

export default function PublicNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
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
  );
}
