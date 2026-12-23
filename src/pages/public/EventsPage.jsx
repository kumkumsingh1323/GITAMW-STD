import PublicNavbar from '../../components/PublicNavbar';
import { Calendar, Code, Palette, Trophy, Users, Rocket, BookOpen, ExternalLink } from 'lucide-react';
import './Events.css';

const upcomingEvents = [
  {
    title: 'SRUJANOTSAV 2025 — Festival of Innovation',
    date: 'January 4, 2025',
    category: 'Technical',
    icon: Rocket,
    color: '#F72568',
    desc: 'GITAMW\'s annual "Festival of Innovation" for Diploma students featuring project exhibitions, technical competitions, and creative showcases. A platform for students to display their innovative ideas and engineering skills.',
    image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=600&q=80',
  },
  {
    title: 'B.Tech Students Orientation Program 2024',
    date: 'August 2024',
    category: 'Academic',
    icon: BookOpen,
    color: '#7c3aed',
    desc: 'Welcome and orientation program for newly admitted B.Tech students. Introduction to academic programs, faculty, campus facilities, rules, and student support services.',
    image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=600&q=80',
  },
  {
    title: 'Diploma Students Freshers Party 2024',
    date: 'September 2024',
    category: 'Cultural',
    icon: Palette,
    color: '#f59e0b',
    desc: 'A grand welcome event for new Diploma students featuring cultural programs, talent showcases, games, and interactive sessions to help freshers bond with seniors and faculty.',
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&q=80',
  },
];

const recentEvents = [
  {
    title: 'NEXUS 2025 — National Level Tech Fest',
    date: 'February 28, 2025',
    category: 'Technical',
    icon: Code,
    color: '#0ea5e9',
    desc: 'GITAMW\'s national level technology festival featuring hackathons, coding contests, technical paper presentations, robotics competitions, and workshops by industry experts.',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&q=80',
  },
  {
    title: 'English Club Activity — Group Discussions',
    date: 'March 2025',
    category: 'Academic',
    icon: Users,
    color: '#22c55e',
    desc: 'Regular English Club sessions focusing on group discussions, public speaking, debate, and communication skill enhancement to prepare students for campus placements.',
    image: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?w=600&q=80',
  },
  {
    title: 'IOT Lab Training Program',
    date: 'April 2025',
    category: 'Technical',
    icon: Rocket,
    color: '#6366f1',
    desc: 'Hands-on training workshop in the state-of-the-art IOT Lab. Students built real-time IoT projects using Arduino, Raspberry Pi, and cloud connectivity platforms.',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&q=80',
  },
  {
    title: 'Sports Day 2024',
    date: 'December 2024',
    category: 'Sports',
    icon: Trophy,
    color: '#ef4444',
    desc: 'Annual Sports Day with inter-department competitions in cricket, volleyball, basketball, badminton, and athletics. Prize distribution ceremony for winners.',
    image: 'https://images.unsplash.com/photo-1541252260730-0412e8e2108e?w=600&q=80',
  },
  {
    title: 'NSS Blood Donation Camp',
    date: 'November 2024',
    category: 'NSS',
    icon: Users,
    color: '#F72568',
    desc: 'NSS unit organized a blood donation camp in coordination with local hospitals. Students voluntarily participated and donated blood to create awareness about its importance.',
    image: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?w=600&q=80',
  },
  {
    title: 'Cognizant Campus Drive 2025',
    date: 'March 2025',
    category: 'Placement',
    icon: BookOpen,
    color: '#14b8a6',
    desc: 'Successful campus recruitment drive by Cognizant. Congratulations to I. Govardhani (ECE) for being selected. The placement cell facilitated the entire process.',
    image: 'https://images.unsplash.com/photo-1521737852567-6949f3f9f2b5?w=600&q=80',
  },
];

const categoryColors = {
  Technical: '#0ea5e9',
  Academic: '#7c3aed',
  Cultural: '#f59e0b',
  Sports: '#ef4444',
  NSS: '#22c55e',
  Placement: '#14b8a6',
};

function EventCard({ event, isLarge }) {
  return (
    <div className={`event-card ${isLarge ? 'event-card-large' : ''}`}>
      <div className="event-img-wrap">
        <img src={event.image} alt={event.title} loading="lazy" />
        <span className="event-cat-badge" style={{ background: categoryColors[event.category] || '#F72568' }}>
          {event.category}
        </span>
      </div>
      <div className="event-body">
        <div className="event-date">
          <Calendar size={13} />
          {event.date}
        </div>
        <h3 className="event-title">{event.title}</h3>
        <p className="event-desc">{event.desc}</p>
        <a href="https://www.gitamw.ac.in/news-recent-events-achievements/" target="_blank" rel="noreferrer" className="event-details-btn" style={{ borderColor: event.color, color: event.color }}>
          View Details <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );
}

export default function EventsPage() {
  return (
    <div className="events-page">
      <PublicNavbar />

      {/* Hero */}
      <section className="page-hero events-hero">
        <div className="page-hero-inner">
          <span className="page-hero-badge">EVENTS</span>
          <h1 className="page-hero-title">
            Events at <span className="text-primary">GITAMW</span>
          </h1>
          <p className="page-hero-subtitle">Technical, Cultural, Sports, NSS, and Academic Events all under one roof</p>
        </div>
      </section>

      {/* Category Filter Tags */}
      <div className="event-cats-bar">
        {['All', 'Technical', 'Cultural', 'Sports', 'NSS', 'Academic', 'Placement'].map(cat => (
          <span key={cat} className="event-cat-tag" style={cat !== 'All' ? { background: `${categoryColors[cat]}15`, color: categoryColors[cat], borderColor: `${categoryColors[cat]}30` } : {}}>
            {cat}
          </span>
        ))}
      </div>

      {/* Upcoming Events */}
      <section className="events-section">
        <div className="events-container">
          <div className="events-section-header">
            <div className="section-tag">UPCOMING</div>
            <h2 className="section-title">Upcoming Events</h2>
          </div>
          <div className="events-grid upcoming-grid">
            {upcomingEvents.map((event, i) => (
              <EventCard key={i} event={event} isLarge={i === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* Recent Events */}
      <section className="events-section" style={{ background: 'var(--color-bg-secondary)' }}>
        <div className="events-container">
          <div className="events-section-header">
            <div className="section-tag">RECENTLY HELD</div>
            <h2 className="section-title">Recent Events &amp; Achievements</h2>
          </div>
          <div className="events-grid recent-grid">
            {recentEvents.map((event, i) => (
              <EventCard key={i} event={event} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="events-cta">
        <div className="events-container">
          <div className="events-cta-inner">
            <h2>Stay Updated on All GITAMW Events</h2>
            <p>Follow us on social media and check the official website for the latest news, events, and achievements.</p>
            <a href="https://www.gitamw.ac.in/news-recent-events-achievements/" target="_blank" rel="noreferrer" className="btn-primary">
              View All Events &amp; News <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <p>© 2026 Gouthami Institute of Technology and Management for Women. All rights reserved. | <a href="https://www.gitamw.ac.in" target="_blank" rel="noreferrer">www.gitamw.ac.in</a></p>
      </footer>
    </div>
  );
}
