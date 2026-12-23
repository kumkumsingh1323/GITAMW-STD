import PublicNavbar from '../../components/PublicNavbar';
import { Building2, GraduationCap, Eye, Target, Star, Award, BookOpen, Users, MapPin, CheckCircle, Shield } from 'lucide-react';
import './About.css';

const accreditations = [
  { title: 'NAAC Accredited', grade: 'B++', desc: 'National Assessment and Accreditation Council — 1st Cycle', icon: Award, color: '#F72568' },
  { title: 'AICTE Approved', grade: '2009', desc: 'All India Council for Technical Education — F.No.AICTE/E&T/AP-NEW/2009-10', icon: Shield, color: '#7c3aed' },
  { title: 'JNTUA Affiliated', grade: 'Since 2009', desc: 'Jawaharlal Nehru Technological University, Anantapur', icon: BookOpen, color: '#0ea5e9' },
  { title: 'UGC Recognized', grade: 'Section 2(f)', desc: 'University Grants Commission Act, 1956', icon: CheckCircle, color: '#22c55e' },
  { title: 'Career360', grade: 'AAA+', desc: 'Career360 Ranking 2023 — Highest tier for engineering colleges', icon: Star, color: '#f59e0b' },
  { title: 'India Today', grade: '2024', desc: '"Best Women\'s Engineering College in AP" — India Today & EduAwardsIndia', icon: Award, color: '#ef4444' },
];

const leadership = [
  {
    role: 'President',
    name: 'Sri. Karunakara Reddy',
    org: 'Mother Teresa Christian Minority Educational Society',
    desc: 'Visionary leader guiding the institution\'s overall strategic direction and growth.',
    initial: 'K',
  },
  {
    role: 'Principal',
    name: 'Dr. (Prof.)',
    org: 'GITAMW, Proddatur',
    desc: 'Academic head responsible for maintaining educational excellence and institutional quality.',
    initial: 'P',
  },
  {
    role: 'Correspondent',
    name: 'Management Representative',
    org: 'Mother Teresa Educational Society',
    desc: 'Liaison between management and institute, overseeing administrative operations.',
    initial: 'C',
  },
  {
    role: 'Director',
    name: 'Academic Director',
    org: 'GITAMW',
    desc: 'Oversees academic programs, faculty development, and curriculum standards.',
    initial: 'D',
  },
];

const quickInfo = [
  { label: 'Established', value: '2009', icon: Building2 },
  { label: 'Campus Area', value: '5.10 Acres', icon: MapPin },
  { label: 'EAMCET Code', value: 'GTMW', icon: GraduationCap },
  { label: 'Students', value: '4,500+', icon: Users },
  { label: 'Faculty', value: '300+', icon: Users },
  { label: 'Programs', value: '9+', icon: BookOpen },
];

export default function AboutPage() {
  return (
    <div className="about-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="page-hero about-hero">
        <div className="page-hero-inner">
          <span className="page-hero-badge">ABOUT US</span>
          <h1 className="page-hero-title">
            Gouthami Institute of Technology <br />
            <span className="text-primary">&amp; Management for Women</span>
          </h1>
          <p className="page-hero-subtitle">Empowering Women Through Quality Technical Education Since 2009</p>
        </div>
      </section>

      {/* Quick Info Strip */}
      <section className="quick-info-strip">
        {quickInfo.map((item, i) => (
          <div key={i} className="quick-info-item">
            <item.icon size={20} color="#F72568" />
            <div>
              <div className="qi-value">{item.value}</div>
              <div className="qi-label">{item.label}</div>
            </div>
          </div>
        ))}
      </section>

      {/* About Institution */}
      <section className="about-section">
        <div className="about-container">
          <div className="about-text-card">
            <div className="section-tag">OUR STORY</div>
            <h2 className="section-title">About the Institution</h2>
            <p className="about-para">
              Gouthami Institute of Technology & Management for Women (GITAMW) was established in <strong>2009 in Proddatur</strong>,
              Kadapa district, Andhra Pradesh, with the noble objective of promoting technical education for women in the backward
              region of Kadapa district.
            </p>
            <p className="about-para">
              It is an institution functioning under the <strong>Mother Teresa Christian Minority Educational Society, Jammalamadugu</strong>.
              The primary objective is to produce highly innovative, motivated, and globally competent leaders in the field of engineering education.
              We offer B.Tech programs in <strong>CSE, ECE, EEE, and AI&ML</strong> to equip women with the skills needed for tomorrow's technology landscape.
            </p>
            <p className="about-para">
              The institute is located on a sprawling <strong>5.10-acre campus</strong>, set amidst a lush green, hillock region, offering a calm
              and congenial atmosphere. The campus is situated on the National Highway between Proddatur and Jammalamadugu, approximately
              <strong> 6 km from Proddatur town</strong> and 60 km from Kadapa (by road).
            </p>
            <p className="about-para">
              GITAMW is housed in magnificent, spacious buildings designed to meet modern standards of engineering institutions.
              The campus is equipped with CC cameras for enhanced surveillance and better management of educational resources.
            </p>
          </div>
          <div className="about-image-card">
            <img
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTYRCqrWNA6Avh7tmx5NRbzKfIFB8mlJzMMRIVodTxmG-4C6yXUdozViTGH&s=10"
              alt="GITAMW Campus Building"
              className="about-img"
            />
            <div className="about-img-overlay">
              <span>GITAMW Campus, Proddatur</span>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="vm-section">
        <div className="about-container">
          <div className="section-header-center">
            <div className="section-tag">OUR PURPOSE</div>
            <h2 className="section-title">Vision &amp; Mission</h2>
          </div>
          <div className="vm-grid">
            <div className="vm-card vision-card">
              <div className="vm-icon-wrap">
                <Eye size={32} color="#F72568" />
              </div>
              <h3>Our Vision</h3>
              <p>
                To be a premier institution that empowers women through excellence in technical education, innovation, and research —
                nurturing globally competent engineers and leaders committed to societal development.
              </p>
            </div>
            <div className="vm-card mission-card">
              <div className="vm-icon-wrap">
                <Target size={32} color="#7c3aed" />
              </div>
              <h3>Our Mission</h3>
              <ul className="mission-list">
                <li>Provide quality technical education that fosters innovation, creativity, and critical thinking.</li>
                <li>Produce highly motivated, globally competent women engineers and leaders.</li>
                <li>Bridge academia and industry for holistic development of students.</li>
                <li>Promote research, ethical values, and social responsibility.</li>
                <li>Create an inclusive environment that encourages women's empowerment.</li>
              </ul>
            </div>
          </div>

          {/* Quality Policy */}
          <div className="quality-card">
            <div className="quality-icon"><Star size={28} color="#f59e0b" /></div>
            <div>
              <h3>Quality Policy</h3>
              <p>
                GITAMW is committed to providing a nurturing academic environment that ensures quality technical education through
                continuous improvement in teaching-learning processes, infrastructure, and student support services. We strive to
                satisfy the expectations of all stakeholders — students, parents, industry, and society — by maintaining high standards
                aligned with NAAC, AICTE, and UGC guidelines.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className="about-section" style={{ background: 'var(--color-bg-secondary)' }}>
        <div className="about-container">
          <div className="section-header-center">
            <div className="section-tag">ADMINISTRATION</div>
            <h2 className="section-title">Our Leadership</h2>
          </div>
          <div className="leadership-grid">
            {leadership.map((l, i) => (
              <div key={i} className="leader-card">
                <div className="leader-avatar">{l.initial}</div>
                <div className="leader-role">{l.role}</div>
                <div className="leader-name">{l.name}</div>
                <div className="leader-org">{l.org}</div>
                <p className="leader-desc">{l.desc}</p>
              </div>
            ))}
          </div>
          <p className="leadership-note">
            For complete administration details, visit <a href="https://www.gitamw.ac.in/administration/principal/" target="_blank" rel="noreferrer">www.gitamw.ac.in</a>
          </p>
        </div>
      </section>

      {/* Accreditations */}
      <section className="accred-section">
        <div className="about-container">
          <div className="section-header-center">
            <div className="section-tag">RECOGNITION</div>
            <h2 className="section-title">Accreditations &amp; Approvals</h2>
          </div>
          <div className="accred-grid">
            {accreditations.map((a, i) => (
              <div key={i} className="accred-card">
                <div className="accred-icon" style={{ background: `${a.color}15`, color: a.color }}>
                  <a.icon size={26} />
                </div>
                <div className="accred-grade" style={{ color: a.color }}>{a.grade}</div>
                <div className="accred-title">{a.title}</div>
                <p className="accred-desc">{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Infrastructure */}
      <section className="infra-section">
        <div className="about-container">
          <div className="section-header-center">
            <div className="section-tag">INFRASTRUCTURE</div>
            <h2 className="section-title">College Infrastructure</h2>
          </div>
          <div className="infra-grid">
            {[
              'Spacious Classrooms & E-Classrooms',
              'Central Library with Digital Resources',
              'Modern Computer Laboratories',
              'Engineering & Specialized Labs',
              'IOT Lab & AIML Labs',
              'Seminar Halls & Auditorium',
              'Residential Hostel Facility',
              'Sports & Gymnasium',
              'Cafeteria & Purified Water',
              'Medical & Safety Centre',
              '24×7 Internet Connectivity',
              'CC Camera Surveillance',
              'Power Backup & Safety Systems',
              'Transportation Facility',
              'Rain Water Harvesting',
              'Barrier-Free Environment',
            ].map((item, i) => (
              <div key={i} className="infra-item">
                <CheckCircle size={16} color="#F72568" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© 2026 Gouthami Institute of Technology and Management for Women. All rights reserved. | <a href="https://www.gitamw.ac.in" target="_blank" rel="noreferrer">www.gitamw.ac.in</a></p>
      </footer>
    </div>
  );
}
