import { useState } from 'react';
import PublicNavbar from '../../components/PublicNavbar';
import { ChevronDown, ChevronUp, BookOpen, FlaskConical, Monitor, Zap, Radio, Calculator, ExternalLink } from 'lucide-react';
import './Academics.css';

const btechDepts = [
  {
    code: 'CSE',
    name: 'Computer Science & Engineering',
    icon: Monitor,
    color: '#F72568',
    intake: '60',
    desc: 'The Department of CSE focuses on programming, algorithms, data structures, software engineering, databases, operating systems, computer networks, and artificial intelligence. Students are equipped with the latest tools and technologies to meet industry demands.',
    highlights: [
      'Fully equipped Computer Laboratories',
      'Experienced and dedicated faculty',
      'Industry-relevant curriculum aligned with JNTUA & AICTE',
      'Student chapters: ACM, CSI',
      'Regular workshops, seminars, and hackathons',
      'Strong placement record',
    ],
    link: 'https://www.gitamw.ac.in/department/btech/cse/',
  },
  {
    code: 'EEE',
    name: 'Electrical & Electronics Engineering',
    icon: Zap,
    color: '#f59e0b',
    intake: '60',
    desc: 'The EEE department trains students in electrical machines, power systems, control systems, power electronics, and renewable energy. Students gain hands-on experience through well-equipped labs and industry internships.',
    highlights: [
      'Electrical Machines & Power Electronics Labs',
      'Focus on Renewable Energy & Smart Grids',
      'Strong foundation in Control Systems',
      'Industry visits and internship programs',
      'Participation in JNTUA inter-college events',
      'IEEE student chapter activities',
    ],
    link: 'https://www.gitamw.ac.in/department/btech/eee/',
  },
  {
    code: 'ECE',
    name: 'Electronics & Communication Engineering',
    icon: Radio,
    color: '#7c3aed',
    intake: '60',
    desc: 'The ECE department covers electronics, communication systems, VLSI design, signal processing, embedded systems, and IoT. State-of-the-art laboratories support both theoretical and practical learning.',
    highlights: [
      'VLSI Design & Embedded Systems Labs',
      'IoT & Communication Labs',
      'Strong placement in IT/Core companies',
      'Focus on Signal Processing & DSP',
      'Regular technical workshops',
      'Industry collaboration for projects',
    ],
    link: 'https://www.gitamw.ac.in/department/btech/ece/',
  },
  {
    code: 'H&S',
    name: 'Humanities & Sciences',
    icon: Calculator,
    color: '#0ea5e9',
    intake: '—',
    desc: 'The H&S department provides the foundational knowledge of Mathematics, Physics, Chemistry, English, and Management Sciences to all B.Tech students. It plays a critical role in building strong analytical and communication skills.',
    highlights: [
      'Foundation for all engineering disciplines',
      'Mathematics, Physics & Chemistry labs',
      'English language communication skills',
      'Analytical & reasoning development',
      'Supports holistic academic growth',
      'Experienced faculty with research publications',
    ],
    link: 'https://www.gitamw.ac.in/department/btech/hs/',
  },
  {
    code: 'CSE (AI&ML)',
    name: 'CSE — Artificial Intelligence & Machine Learning',
    icon: FlaskConical,
    color: '#22c55e',
    intake: '60',
    desc: 'A specialized branch focused on Artificial Intelligence, Machine Learning, Deep Learning, Data Science, and Python programming. Students learn cutting-edge technologies for data-driven decision making and intelligent systems development.',
    highlights: [
      'Dedicated AI & ML Laboratory',
      'Python, TensorFlow, PyTorch & Data Science tools',
      'Industry-aligned projects & capstone projects',
      'Collaboration with tech companies',
      'Focus on Data Analytics & Computer Vision',
      'Research opportunities in emerging AI domains',
    ],
    link: 'https://www.gitamw.ac.in/department/btech/ai-ml/',
  },
];

const academicResources = [
  { title: 'B.Tech Academic Calendar', desc: 'Official academic schedule, exam dates, and event calendar for B.Tech programs.', link: 'https://www.gitamw.ac.in/btech_academic_cal/', label: 'View Calendar' },
  { title: 'Diploma Academic Calendar', desc: 'Academic schedule and important dates for Diploma programs.', link: 'https://www.gitamw.ac.in/diploma_ac_cal/', label: 'View Calendar' },
  { title: 'B.Tech Academic Regulations', desc: 'Rules, regulations, and guidelines for B.Tech students as per JNTUA.', link: 'https://www.gitamw.ac.in/btech_reg/', label: 'View Regulations' },
  { title: 'Diploma Regulations', desc: 'Academic rules and regulations for Diploma students.', link: 'https://www.gitamw.ac.in/diploma_reg/', label: 'View Regulations' },
  { title: 'Examination Cell', desc: 'Examination schedules, hall tickets, results, and exam-related information.', link: 'https://www.gitamw.ac.in/examination-cell/', label: 'Visit' },
  { title: 'IQAC', desc: 'Internal Quality Assurance Cell — ensuring academic and institutional quality.', link: 'https://www.gitamw.ac.in/internal-quality-assurance-cell-iqac/', label: 'Learn More' },
  { title: 'Central Library', desc: 'Digital and physical library resources with over thousands of books and journals.', link: 'https://www.gitamw.ac.in/central-libray/', label: 'Explore Library' },
  { title: 'Academic Collaborations', desc: 'MOUs and academic partnerships with leading industries and institutions.', link: 'https://www.gitamw.ac.in/academic-collaboration/', label: 'View MOUs' },
];

export default function AcademicsPage() {
  const [expandedDept, setExpandedDept] = useState(null);

  return (
    <div className="academics-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="page-hero academics-hero">
        <div className="page-hero-inner">
          <span className="page-hero-badge">ACADEMICS</span>
          <h1 className="page-hero-title">
            Academic Programs at <span className="text-primary">GITAMW</span>
          </h1>
          <p className="page-hero-subtitle">JNTUA Affiliated · AICTE Approved · UGC Recognized · NAAC B++</p>
        </div>
      </section>

      {/* B.Tech Programs */}
      <section className="acad-section">
        <div className="acad-container">
          <div className="section-header-center">
            <div className="section-tag">UNDERGRADUATE</div>
            <h2 className="section-title">B.Tech Programs</h2>
            <p className="section-subtitle">4-Year Bachelor of Technology — Affiliated to JNTUA, Approved by AICTE</p>
            <p className="section-subtitle" style={{ marginTop: '0.5rem', fontWeight: 600, color: '#111' }}>
              Offered Branches: <span style={{ color: '#F72568' }}>CSE, ECE, EEE, AI&ML</span>
            </p>
          </div>

          <div className="dept-list">
            {btechDepts.map((dept, i) => (
              <div key={i} className={`dept-card ${expandedDept === `btech-${i}` ? 'expanded' : ''}`}>
                <div className="dept-card-header" onClick={() => setExpandedDept(expandedDept === `btech-${i}` ? null : `btech-${i}`)}>
                  <div className="dept-left">
                    <div className="dept-icon" style={{ background: `${dept.color}15`, color: dept.color }}>
                      <dept.icon size={24} />
                    </div>
                    <div>
                      <div className="dept-code" style={{ color: dept.color }}>{dept.code}</div>
                      <div className="dept-name">{dept.name}</div>
                      {dept.intake !== '—' && <div className="dept-intake">Intake: {dept.intake} Students</div>}
                    </div>
                  </div>
                  <button className="dept-toggle-btn" style={{ color: dept.color }}>
                    {expandedDept === `btech-${i}` ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    <span>{expandedDept === `btech-${i}` ? 'View Less' : 'View More'}</span>
                  </button>
                </div>

                {expandedDept === `btech-${i}` && (
                  <div className="dept-card-body">
                    <p className="dept-desc">{dept.desc}</p>
                    <h4 className="dept-highlights-title">Department Highlights</h4>
                    <ul className="dept-highlights">
                      {dept.highlights.map((h, j) => (
                        <li key={j}>
                          <span className="highlight-dot" style={{ background: dept.color }}></span>
                          {h}
                        </li>
                      ))}
                    </ul>
                    <a href={dept.link} target="_blank" rel="noreferrer" className="dept-link-btn" style={{ background: dept.color }}>
                      <ExternalLink size={14} /> Visit Department Page
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Academic Resources */}
      <section className="acad-section">
        <div className="acad-container">
          <div className="section-header-center">
            <div className="section-tag">RESOURCES</div>
            <h2 className="section-title">Academic Resources</h2>
          </div>
          <div className="resources-grid">
            {academicResources.map((r, i) => (
              <div key={i} className="resource-card">
                <BookOpen size={20} color="#F72568" />
                <div className="resource-content">
                  <div className="resource-title">{r.title}</div>
                  <p className="resource-desc">{r.desc}</p>
                  <a href={r.link} target="_blank" rel="noreferrer" className="resource-link">
                    {r.label} <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EAMCET Info */}
      <section className="eamcet-banner">
        <div className="acad-container">
          <div className="eamcet-inner">
            <div>
              <h2>Admissions Open 2025–26</h2>
              <p>Apply for B.Tech &amp; Diploma programs. EAMCET Code: <strong>GTMW</strong></p>
            </div>
            <div className="eamcet-actions">
              <a href="https://www.gitamw.ac.in/admission-process-guidelines/" target="_blank" rel="noreferrer" className="btn-primary">
                Admission Process
              </a>
              <a href="https://www.gitamw.ac.in/admission-fee-structure/" target="_blank" rel="noreferrer" className="btn-outline-white">
                Fee Structure
              </a>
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
