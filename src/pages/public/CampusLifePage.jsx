import { useState } from 'react';
import PublicNavbar from '../../components/PublicNavbar';
import { Library, Monitor, FlaskConical, Home, Trophy, Dumbbell, UtensilsCrossed, Bus, Wifi, Presentation, Users, Music, Code, X } from 'lucide-react';
import './CampusLife.css';

const facilities = [
  {
    icon: Library,
    title: 'Central Library',
    color: '#F72568',
    desc: 'The central library is well-stocked with thousands of books, national and international journals, e-books, and digital resources. Students have access to NPTEL and other online learning platforms.',
  },
  {
    icon: Monitor,
    title: 'Computer Laboratories',
    color: '#7c3aed',
    desc: 'State-of-the-art computer labs with high-end systems, licensed software, and 24×7 internet connectivity. Equipped with the latest hardware to support all engineering disciplines.',
  },
  {
    icon: FlaskConical,
    title: 'Engineering Labs',
    color: '#0ea5e9',
    desc: 'Fully equipped departmental labs for CSE, EEE, ECE, AI&ML, and H&S. Includes IOT Lab, AIML Lab, VLSI Lab, Embedded Systems Lab, and more.',
  },
  {
    icon: Presentation,
    title: 'Seminar Halls & Auditorium',
    color: '#f59e0b',
    desc: 'Spacious seminar halls and auditoriums for academic events, guest lectures, workshops, and cultural programs. Equipped with modern audio-visual systems.',
  },
  {
    icon: Home,
    title: 'Hostel',
    color: '#22c55e',
    desc: 'Comfortable residential hostel facility for outstation students with hygienic food, safe environment, and all essential amenities under proper supervision.',
  },
  {
    icon: Trophy,
    title: 'Sports Facilities',
    color: '#ef4444',
    desc: 'Dedicated sports complex with facilities for cricket, volleyball, badminton, basketball, athletics, kabaddi, and more. Students are encouraged to represent at university and state level.',
  },
  {
    icon: Dumbbell,
    title: 'Gymnasium',
    color: '#6366f1',
    desc: 'Modern gymnasium with fitness equipment for physical wellness of students and staff. Regular fitness programs and health awareness sessions are conducted.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Cafeteria',
    color: '#f97316',
    desc: 'Clean and hygienic cafeteria serving nutritious meals at affordable rates. The canteen committee ensures food quality and hygiene standards are always maintained.',
  },
  {
    icon: Bus,
    title: 'Transportation',
    color: '#14b8a6',
    desc: 'College-owned bus service covering major routes across Proddatur and surrounding areas. Safe and reliable transportation with trained drivers and attendants.',
  },
  {
    icon: Wifi,
    title: 'Internet Facility',
    color: '#F72568',
    desc: 'GITAMW provides 24×7 × 365 days high-speed internet connectivity across the campus. Students can access online resources, e-learning platforms, and NPTEL courses anytime.',
  },
  {
    icon: Monitor,
    title: 'E-Classrooms',
    color: '#7c3aed',
    desc: 'Smart classrooms with digital boards, projectors, and modern teaching aids enabling interactive and engaging learning experiences for students.',
  },
  {
    icon: FlaskConical,
    title: 'Board Room & Discussion Chambers',
    color: '#0ea5e9',
    desc: 'Dedicated board room and discussion chambers for faculty meetings, student group discussions, project reviews, and administrative activities.',
  },
];

const activities = [
  {
    icon: Code,
    title: 'Technical Clubs',
    color: '#F72568',
    items: ['Science & Technology Club', 'Innovation Club', 'IOT Club', 'AI & ML Club', 'Coding Club', 'Robotics Club'],
  },
  {
    icon: Music,
    title: 'Cultural Activities',
    color: '#7c3aed',
    items: ['Annual Cultural Fest', 'Music & Dance', 'Art & Craft', 'Debate & Elocution', 'Rangoli & Drawing', 'Drama & Skit'],
  },
  {
    icon: Users,
    title: 'NSS Activities',
    color: '#22c55e',
    items: ['Blood Donation Camps', 'Swachh Bharat Abhiyan', 'Tree Plantation', 'Village Awareness Programs', 'Health & Hygiene Drives', 'Social Service Camps'],
  },
  {
    icon: Trophy,
    title: 'Sports Activities',
    color: '#f59e0b',
    items: ['Inter-College Tournaments', 'JNTUA Sports Events', 'State Level Competitions', 'Yoga & Fitness Programs', 'Indoor Games', 'Athletics Events'],
  },
];

const galleryImages = [
  {
    src: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYRCqrWNA6Avh7tmx5NRbzKfIFB8mlJzMMRIVodTxmG-4C6yXUdozViTGH&s=10',
    caption: 'GITAMW Campus Building',
    category: 'Campus',
  },
  {
    src: 'https://images.unsplash.com/photo-1562774053-701939374585?w=600&q=80',
    caption: 'College Library',
    category: 'Library',
  },
  {
    src: 'https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?w=600&q=80',
    caption: 'Computer Laboratory',
    category: 'Labs',
  },
  {
    src: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&q=80',
    caption: 'Sports Facilities',
    category: 'Sports',
  },
  {
    src: 'https://images.unsplash.com/photo-1519452635265-7b1fbfd1e4e0?w=600&q=80',
    caption: 'Seminar Hall',
    category: 'Facilities',
  },
  {
    src: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=600&q=80',
    caption: 'Student Activities',
    category: 'Events',
  },
  {
    src: 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?w=600&q=80',
    caption: 'Hostel Facility',
    category: 'Hostel',
  },
  {
    src: 'https://images.unsplash.com/photo-1574280363402-2f672940d966?w=600&q=80',
    caption: 'Gymnasium',
    category: 'Sports',
  },
  {
    src: 'https://images.unsplash.com/photo-1567521464027-f127ff144326?w=600&q=80',
    caption: 'Cafeteria',
    category: 'Facilities',
  },
];

export default function CampusLifePage() {
  const [lightbox, setLightbox] = useState(null);

  return (
    <div className="campus-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="page-hero campus-hero">
        <div className="page-hero-inner">
          <span className="page-hero-badge">CAMPUS LIFE</span>
          <h1 className="page-hero-title">
            Life at <span className="text-primary">GITAMW</span>
          </h1>
          <p className="page-hero-subtitle">A vibrant, safe, and empowering campus experience for every woman engineer</p>
        </div>
      </section>

      {/* Campus Overview */}
      <section className="campus-section">
        <div className="campus-container">
          <div className="campus-overview-grid">
            <div>
              <div className="section-tag">OUR CAMPUS</div>
              <h2 className="section-title">A World-Class Campus<br/>in a Green Hillock Setting</h2>
              <p className="campus-para">
                GITAMW is located on a sprawling <strong>5.10-acre campus</strong> amidst a lush green, hillock region on the National Highway between Proddatur and Jammalamadugu.
                The campus offers a calm, congenial atmosphere perfect for focused learning and overall development.
              </p>
              <p className="campus-para">
                The campus features magnificent, spacious buildings equipped with CC cameras, power backup, purified water facilities, and a barrier-free environment to support all students including differently-abled individuals.
              </p>
              <div className="campus-stats-row">
                {[
                  { val: '5.10', unit: 'Acres', label: 'Campus Area' },
                  { val: '12+', unit: 'Labs', label: 'Laboratories' },
                  { val: '24×7', unit: 'Internet', label: 'Connectivity' },
                  { val: '100%', unit: 'Power', label: 'Backup' },
                ].map((s, i) => (
                  <div key={i} className="campus-stat">
                    <span className="cs-val">{s.val}</span>
                    <span className="cs-unit">{s.unit}</span>
                    <span className="cs-label">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="campus-img-wrap">
              <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYRCqrWNA6Avh7tmx5NRbzKfIFB8mlJzMMRIVodTxmG-4C6yXUdozViTGH&s=10" alt="GITAMW Campus" className="campus-main-img" />
            </div>
          </div>
        </div>
      </section>

      {/* Facilities Grid */}
      <section className="campus-section" style={{ background: 'var(--color-bg-secondary)' }}>
        <div className="campus-container">
          <div className="section-header-center">
            <div className="section-tag">INFRASTRUCTURE</div>
            <h2 className="section-title">Campus Facilities</h2>
          </div>
          <div className="facilities-grid">
            {facilities.map((f, i) => (
              <div key={i} className="facility-card">
                <div className="facility-icon" style={{ background: `${f.color}15`, color: f.color }}>
                  <f.icon size={24} />
                </div>
                <h3 className="facility-title">{f.title}</h3>
                <p className="facility-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Student Activities */}
      <section className="campus-section">
        <div className="campus-container">
          <div className="section-header-center">
            <div className="section-tag">STUDENT LIFE</div>
            <h2 className="section-title">Student Activities &amp; Clubs</h2>
          </div>
          <div className="activities-grid">
            {activities.map((a, i) => (
              <div key={i} className="activity-card">
                <div className="activity-header" style={{ borderLeft: `4px solid ${a.color}` }}>
                  <div className="activity-icon" style={{ background: `${a.color}15`, color: a.color }}>
                    <a.icon size={20} />
                  </div>
                  <h3 style={{ color: a.color }}>{a.title}</h3>
                </div>
                <ul className="activity-list">
                  {a.items.map((item, j) => (
                    <li key={j}>
                      <span className="act-dot" style={{ background: a.color }}></span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Photo Gallery */}
      <section className="campus-section gallery-section" style={{ background: 'var(--color-bg-secondary)' }}>
        <div className="campus-container">
          <div className="section-header-center">
            <div className="section-tag">GALLERY</div>
            <h2 className="section-title">Campus Photo Gallery</h2>
            <p style={{ color: '#888', fontSize: '0.9rem' }}>Click any image to view it in full size</p>
          </div>
          <div className="gallery-grid">
            {galleryImages.map((img, i) => (
              <div key={i} className="gallery-item" onClick={() => setLightbox(img)}>
                <img src={img.src} alt={img.caption} loading="lazy" />
                <div className="gallery-overlay">
                  <span className="gallery-caption">{img.caption}</span>
                  <span className="gallery-cat">{img.category}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox */}
      {lightbox && (
        <div className="lightbox-backdrop" onClick={() => setLightbox(null)}>
          <div className="lightbox-inner" onClick={e => e.stopPropagation()}>
            <button className="lightbox-close" onClick={() => setLightbox(null)}><X size={24} /></button>
            <img src={lightbox.src} alt={lightbox.caption} className="lightbox-img" />
            <div className="lightbox-caption">{lightbox.caption}</div>
          </div>
        </div>
      )}

      <footer className="landing-footer">
        <p>© 2026 Gouthami Institute of Technology and Management for Women. All rights reserved. | <a href="https://www.gitamw.ac.in" target="_blank" rel="noreferrer">www.gitamw.ac.in</a></p>
      </footer>
    </div>
  );
}
