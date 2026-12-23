import { useState, useEffect } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { Calendar, Award, BookOpen, Rocket, BarChart2, Clock, ChevronRight, Megaphone, Trophy, Briefcase, Code, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';
import { friendlyDateLabel, getEventStatus, isAudienceRelevant } from '../../utils/events';
import { matchesStudentAudience } from '../../utils/studentAudience';

const todaySchedule = [];

const DEFAULT_CERT_GOAL = 10;
const CERT_CATEGORY_COLORS = {
  Hackathon: '#F72568', Internship: '#8b5cf6', Workshop: '#f59e0b',
  Course: '#3b82f6', Technical: '#06b6d4', Cultural: '#ec4899',
  Sports: '#22c55e', Achievement: '#f97316',
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [counts, setCounts] = useState({ materials: 0, internships: 0, events: 0, hackathons: 0 });
  const [announcements, setAnnouncements] = useState([]);
  const [certs, setCerts] = useState([]);
  const [careerGoal, setCareerGoal] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [projectCount, setProjectCount] = useState(0);

  useEffect(() => {
    const loadProjects = () => {
      try {
        const savedProjects = JSON.parse(localStorage.getItem('student_projects') || '[]');
        setProjectCount(Array.isArray(savedProjects) ? savedProjects.length : 0);
      } catch {
        setProjectCount(0);
      }
    };
    loadProjects();
    window.addEventListener('storage', loadProjects);
    window.addEventListener('student-projects-updated', loadProjects);
    return () => {
      window.removeEventListener('storage', loadProjects);
      window.removeEventListener('student-projects-updated', loadProjects);
    };
  }, []);

  // Fetch uploads
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'uploads'));
    const unsub = onSnapshot(q, (snap) => {
      let allData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const filteredData = allData.filter(item => matchesStudentAudience(item, user));

      const newCounts = { materials: 0, internships: 0, events: 0, hackathons: 0 };
      filteredData.forEach(item => {
        if (item.category === 'materials') newCounts.materials++;
        if (item.category === 'internships') newCounts.internships++;
        if (item.category === 'events') newCounts.events++;
        if (item.category === 'hackathons') newCounts.hackathons++;
      });
      setCounts(newCounts);

      const recentEvents = filteredData
        .filter(item => item.category === 'events' || item.category === 'announcements' || item.category === 'hackathons' || item.category === 'others')
        .sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0))
        .slice(0, 4)
        .map(e => ({
          title: e.title,
          desc: e.description || 'New announcement posted.',
          date: new Date(e.createdAt?.toMillis() || Date.now()).toLocaleDateString(),
          category: e.category.charAt(0).toUpperCase() + e.category.slice(1),
          color: e.category === 'events' ? '#8b5cf6' : e.category === 'hackathons' ? '#14b8a6' : e.category === 'announcements' ? '#ec4899' : '#f59e0b'
        }));
      setAnnouncements(recentEvents);
    }, (error) => {
      console.error('Failed to load faculty uploads for student dashboard:', error);
    });

    return () => {
      unsub();
    };
  }, [user]);

  // Fetch real certificates for this student
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'certificates'), where('studentId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setCerts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = onSnapshot(doc(db, 'career_goals', user.uid), (snapshot) => {
      setCareerGoal(snapshot.exists() ? snapshot.data() : null);
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = onSnapshot(query(collection(db, 'events')), (snapshot) => {
      const relevant = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .filter((event) => isAudienceRelevant(event, user))
        .filter((event) => getEventStatus(event) !== 'Completed')
        .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
        .slice(0, 5);
      setUpcomingEvents(relevant);
    });
    const timer = window.setInterval(() => setUpcomingEvents((current) => [...current]), 60000);
    return () => { unsub(); window.clearInterval(timer); };
  }, [user]);

  // Build category breakdown
  const certByCategory = certs.reduce((acc, c) => {
    acc[c.category] = (acc[c.category] || 0) + 1;
    return acc;
  }, {});
  const certificateGoal = careerGoal?.certificateTarget || DEFAULT_CERT_GOAL;
  const certPct = Math.min(Math.round((certs.length / certificateGoal) * 100), 100);

  const overviewCards = [
    { label: 'Total Certificates', value: certs.length, icon: Award, color: '#F72568', bg: '#FFE5EF' },
    { label: 'Hackathons', value: counts.hackathons, icon: Trophy, color: '#8b5cf6', bg: '#f3e8ff' },
    { label: 'Internships', value: counts.internships, icon: Briefcase, color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Upcoming Events', value: upcomingEvents.length, icon: Calendar, color: '#06b6d4', bg: '#ecfeff' },
    { label: 'Projects', value: projectCount, icon: Code, color: '#f59e0b', bg: '#fffbeb' },
  ];

  return (
    <div className="student-dashboard animate-fade-in">
      {/* Greeting */}
      <div className="dash-greeting">
        <div>
          <h1>Welcome back, {user?.name || 'Student'}! 👋</h1>
          <p>Ready to learn, achieve and grow today?</p>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="overview-grid">
        {overviewCards.map((card, i) => (
          <button
            key={i}
            type="button"
            className="overview-card"
            style={{ animationDelay: `${i * 0.08}s`, textAlign: 'left', cursor: 'pointer' }}
            onClick={() => {
              const routes = {
                'Total Certificates': '/student/certificates',
                Hackathons: '/student/hackathons',
                Internships: '/student/internships',
                'Upcoming Events': '/student/events',
                Projects: '/student/projects',
              };
              navigate(routes[card.label]);
            }}
          >
            <div className="overview-icon" style={{ background: card.bg, color: card.color }}>
              <card.icon size={22} />
            </div>
            <div>
              <p className="overview-label">{card.label}</p>
              <h3 className="overview-value">{card.value}</h3>
            </div>
          </button>
        ))}
      </div>

      <div className="dash-card" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: '#FCE7EF', color: '#E91E63', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Target size={22} />
          </div>
          <div>
            <p style={{ margin: 0, color: '#888', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>My Goal</p>
            <h3 style={{ margin: '3px 0 0', fontSize: '1.1rem' }}>{careerGoal?.name || 'Set your career goal'}</h3>
            {careerGoal && <p style={{ margin: '2px 0 0', color: '#666', fontSize: '0.82rem' }}>{careerGoal.level} · {careerGoal.studyHours} hours/week</p>}
          </div>
        </div>
        <button className="link-btn" onClick={() => navigate('/student/career')}>Open Career Suite <ChevronRight size={14} /></button>
      </div>

      <div className="dash-card" style={{ width: '100%', marginBottom: '1.25rem' }}>
        <div className="card-header">
          <h3><Calendar size={18} /> Upcoming Events</h3>
          <button className="link-btn" onClick={() => navigate('/student/events')}>View All <ChevronRight size={14} /></button>
        </div>
        {upcomingEvents.length ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '10px' }}>
            {upcomingEvents.map((event) => {
              const validDate = /^\\d{4}-\\d{2}-\\d{2}$/.test(event.date || '');
              const eventDate = validDate ? new Date(`${event.date}T12:00:00+05:30`) : null;
              return (
              <button key={event.id} onClick={() => navigate('/student/events')} style={{ border: friendlyDateLabel(event.date) === 'Today' ? '2px solid #E91E63' : '1px solid #eee', background: '#fff', borderRadius: 12, padding: '10px', textAlign: 'left', cursor: 'pointer', display: 'flex', gap: 8 }}>
                <div style={{ width: 48, height: 48, borderRadius: 8, background: friendlyDateLabel(event.date) === 'Today' ? '#E91E63' : '#FCE7EF', color: friendlyDateLabel(event.date) === 'Today' ? '#fff' : '#E91E63', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <strong>{validDate ? event.date.slice(-2) : '--'}</strong>
                  <span style={{ fontSize: '.65rem' }}>{eventDate ? new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).format(eventDate) : 'TBD'}</span>
                </div>
                <div style={{ minWidth: 0 }}>
                  <strong style={{ fontSize: '.82rem', display: 'block', color: '#1F2937' }}>{event.title}</strong>
                  <span style={{ color: '#E91E63', fontSize: '.72rem', fontWeight: 700 }}>{friendlyDateLabel(event.date)}</span>
                  <p style={{ margin: '3px 0 0', color: '#888', fontSize: '.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{event.venue}</p>
                </div>
              </button>
              );
            })}
          </div>
        ) : <p style={{ color: '#888', fontSize: '.85rem', margin: 0 }}>No upcoming events.</p>}
      </div>

      {/* Middle Row: Schedule + Certificate Analytics */}
      <div className="dash-row">
        {/* Today's Schedule */}
        <div className="dash-card schedule-card">
          <div className="card-header">
            <h3><Clock size={18} /> Today's Schedule</h3>
            <button className="link-btn" onClick={() => navigate('/student/timetable')}>View Timetable <ChevronRight size={14} /></button>
          </div>
          <div className="schedule-list">
            {todaySchedule.length > 0 ? todaySchedule.map((item, i) => (
              <div key={i} className="schedule-item">
                <span className="schedule-time">{item.time}</span>
                <div className="schedule-info">
                  <span className="schedule-subject">{item.subject}</span>
                  <span className={`schedule-type ${item.type.toLowerCase()}`}>{item.type}</span>
                </div>
              </div>
            )) : <p style={{ color: '#aaa', fontStyle: 'italic', textAlign: 'center', marginTop: '1rem' }}>No classes scheduled for today.</p>}
          </div>
        </div>

        {/* Certificate Analytics */}
        <div className="dash-card perf-card">
          <div className="card-header">
            <h3><Award size={18} /> Certificate Progress</h3>
            <button className="link-btn" onClick={() => navigate('/student/certificates')}>View All <ChevronRight size={14} /></button>
          </div>

          {/* Overall progress bar */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: '0.82rem', color: '#555', fontWeight: 600 }}>Overall Progress</span>
              <span style={{ fontSize: '0.82rem', color: '#F72568', fontWeight: 700 }}>{certs.length} / {certificateGoal} ({certPct}%)</span>
            </div>
            <div style={{ height: 10, background: '#f0f0f0', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${certPct}%`, background: 'linear-gradient(90deg, #F72568, #ff6b9d)', borderRadius: 99, transition: 'width 0.6s ease' }} />
            </div>
            <p style={{ fontSize: '0.75rem', color: '#aaa', marginTop: 4 }}>Goal: {certificateGoal} certificates</p>
          </div>

          {/* Category breakdown */}
          {Object.keys(certByCategory).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {Object.entries(certByCategory).map(([cat, count]) => {
                const pct = Math.round((count / certs.length) * 100);
                const color = CERT_CATEGORY_COLORS[cat] || '#888';
                return (
                  <div key={cat}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#444' }}>{cat}</span>
                      <span style={{ fontSize: '0.78rem', color, fontWeight: 700 }}>{count} cert{count > 1 ? 's' : ''} · {pct}%</span>
                    </div>
                    <div style={{ height: 6, background: '#f0f0f0', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '1rem 0', color: '#bbb', fontSize: '0.85rem', fontStyle: 'italic' }}>
              <Award size={32} color="#eee" style={{ display: 'block', margin: '0 auto 0.5rem' }} />
              No certificates uploaded yet.<br />
              <span
                style={{ color: '#F72568', cursor: 'pointer', fontWeight: 600, fontStyle: 'normal' }}
                onClick={() => navigate('/student/certificates')}
              >
                Upload your first certificate →
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Announcements */}
      <div className="dash-row">
        <div className="dash-card announcements-card" style={{ width: '100%' }}>
          <div className="card-header">
            <h3><Megaphone size={18} /> Recent Announcements</h3>
          </div>
          <div className="announce-list">
            {announcements.length > 0 ? announcements.map((a, i) => (
              <div key={i} className="announce-item">
                <div className="announce-dot" style={{ background: a.color }}></div>
                <div className="announce-info">
                  <div className="announce-top">
                    <span className="announce-cat" style={{ color: a.color }}>{a.category}</span>
                    <span className="announce-date">{a.date}</span>
                  </div>
                  <h4>{a.title}</h4>
                  <p>{a.desc}</p>
                </div>
              </div>
            )) : <p style={{ color: '#aaa', fontStyle: 'italic', textAlign: 'center', marginTop: '1rem' }}>No recent announcements.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
