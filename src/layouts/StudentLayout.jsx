import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  GraduationCap, Search, Bell, LogOut, X,
  Home, Book, FileText, BarChart2, Clock,
  Calendar, File, Award, BookOpen, Rocket,
  PartyPopper, Briefcase, Code, Users, Bot, Settings, User, MessageSquare, Target
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useEffect, useMemo, useRef, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';
import AIAssistant from '../components/AIAssistant';
import EventsTicker from '../components/EventsTicker';
import { matchesStudentAudience } from '../utils/studentAudience';
import './StudentLayout.css';

export default function StudentLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, showWelcome } = useAuth();
  const audienceUser = useMemo(() => ({
    year: user?.year,
    department: user?.department,
    semester: user?.semester,
    section: user?.section,
  }), [user?.year, user?.department, user?.semester, user?.section]);
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [showNotif, setShowNotif] = useState(false);
  const [sysNotifs, setSysNotifs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const notifContainerRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!showNotif) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!notifContainerRef.current?.contains(event.target)) setShowNotif(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setShowNotif(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showNotif]);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  useEffect(() => {
    if (!user?.uid) return;
    // Messages
    const convRef = collection(db, 'conversations');
    const q = query(convRef, where('participants', 'array-contains', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const total = snap.docs.reduce((s, d) => s + (d.data().unreadBy?.[user.uid] || 0), 0);
      setUnreadMsgs(total);
    });

    // System Notifications
    const notifRef = collection(db, 'notifications');
    const unsubNotif = onSnapshot(notifRef, (snap) => {
      let allNotifs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Filter for student
      const valid = allNotifs.filter(n => {
        return matchesStudentAudience(n, audienceUser);
      });
      valid.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      const unread = valid.filter((notif) => !notif.readBy?.includes(user.uid));
      const read = valid.filter((notif) => notif.readBy?.includes(user.uid)).slice(0, 10);
      setSysNotifs([...unread, ...read]);
    });

    return () => {
      unsub();
      unsubNotif();
    };
  }, [user?.uid, audienceUser]);

  // Clear badge when visiting the corresponding page
  useEffect(() => {
    if (!user?.uid || sysNotifs.length === 0) return;
    const unreadOnCurrentPage = sysNotifs.filter(
      n => !n.readBy?.includes(user.uid) && n.link === location.pathname
    );
    if (unreadOnCurrentPage.length > 0) {
      unreadOnCurrentPage.forEach(async (notif) => {
        try {
          await updateDoc(doc(db, 'notifications', notif.id), {
            readBy: arrayUnion(user.uid)
          });
        } catch (err) {
          console.error("Failed to mark notification as read", err);
        }
      });
    }
  }, [location.pathname, sysNotifs, user?.uid]);

  const unreadNotifsCount = sysNotifs.filter(n => !n.readBy?.includes(user.uid)).length;
  const totalBadgeCount = unreadMsgs + unreadNotifsCount;
  
  const getBadgeForLink = (path) => {
    if (path === '/student/messages') return unreadMsgs;
    return sysNotifs.filter(n => !n.readBy?.includes(user.uid) && n.link === path).length;
  };

  const handleNotifClick = async (notif) => {
    setShowNotif(false);
    if (!notif.readBy?.includes(user.uid)) {
      await updateDoc(doc(db, 'notifications', notif.id), {
        readBy: arrayUnion(user.uid)
      });
    }
    if (notif.link) {
      navigate(notif.link);
      requestAnimationFrame(() => contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' }));
    }
  };

  if (!user || user.role !== 'student') {
    navigate('/login');
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSearch = (event) => {
    if (event.key !== 'Enter') return;
    const query = searchQuery.trim().toLowerCase();
    if (!query) return;
    const match = sidebarLinks.find((link) => link.name.toLowerCase().includes(query));
    if (match) {
      navigate(match.path);
      setSearchQuery('');
    }
  };

  const sidebarLinks = [
    { name: 'Dashboard', icon: Home, path: '/student' },
    { name: 'About GITMW', icon: GraduationCap, path: '/about' },
    { name: 'Attendance', icon: Calendar, path: '/student/attendance' },
    { name: 'Assignments', icon: FileText, path: '/student/assignments' },
    { name: 'Timetable', icon: Clock, path: '/student/timetable' },
    { name: 'Study Materials', icon: File, path: '/student/materials' },
    { name: 'Certificates', icon: Award, path: '/student/certificates' },
    { name: 'Career Growth', icon: Target, path: '/student/career' },
    { name: 'Hackathons', icon: Rocket, path: '/student/hackathons' },
    { name: 'Events', icon: PartyPopper, path: '/student/events' },
    { name: 'Internships', icon: Briefcase, path: '/student/internships' },
    { name: 'Projects', icon: Code, path: '/student/projects' },
    { name: 'Messages', icon: MessageSquare, path: '/student/messages' },
    { name: 'Profile', icon: User, path: '/student/profile' },
    { name: 'Settings', icon: Settings, path: '/student/settings' }
  ].map(link => ({ ...link, badge: getBadgeForLink(link.path) }));

  return (
    <div className="dashboard-layout">
      {/* Welcome Animation Overlay */}
      {showWelcome && (
        <div className="welcome-overlay">
          <div className="welcome-content animate-scale-in">
            <h1>Successfully Logged In! 👋</h1>
            <p>Welcome, {user.name} — ready to learn, achieve and grow today?</p>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <GraduationCap size={26} color="#F72568" />
          <span>GITMW</span>
        </div>

        <nav className="sidebar-nav">
          {sidebarLinks.map((link) => (
            <NavLink
              key={link.name}
              to={link.path}
              end={link.path === '/student'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <link.icon size={18} />
              <span>{link.name}</span>
              {link.badge > 0 && (
                <span style={{
                  marginLeft: 'auto',
                  background: 'linear-gradient(135deg,#F72568,#c4175b)',
                  color: '#fff',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  borderRadius: '50px',
                  padding: '0.1rem 0.42rem',
                  minWidth: '18px',
                  textAlign: 'center',
                  boxShadow: '0 2px 8px rgba(247,37,104,0.4)'
                }}>{link.badge}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <button className="sidebar-logout" onClick={handleLogout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </aside>

      {/* Main */}
      <main className="dashboard-main">
        <EventsTicker user={user} />
        <header className="topbar">
          <div className="search-box">
            <Search size={18} color="#aaa" />
            <input
              type="text"
              placeholder="Search campus..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={handleSearch}
              aria-label="Search campus"
            />
          </div>
          <div className="topbar-right">
            <div ref={notifContainerRef} style={{ position: 'relative' }}>
              <button className="topbar-icon-btn" aria-label="Notifications" aria-expanded={showNotif} onClick={() => setShowNotif(!showNotif)}>
                <Bell size={20} />
                <span className="notif-dot" style={{ display: totalBadgeCount > 0 ? 'block' : 'none' }}></span>
              </button>
              {showNotif && (
                <div style={{
                  position: 'absolute',
                  top: '120%',
                  right: 0,
                  width: '300px',
                  background: '#fff',
                  border: '1px solid #eee',
                  borderRadius: '12px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                  padding: '1rem',
                  zIndex: 100,
                  maxHeight: '400px',
                  overflowY: 'auto'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #eee', paddingBottom: '8px', marginBottom: '10px' }}>
                    <h4 style={{ margin: 0, fontSize: '1rem', color: '#111' }}>Notifications</h4>
                    <button type="button" aria-label="Close notifications" onClick={() => setShowNotif(false)} style={{ border: 0, background: 'transparent', color: '#666', cursor: 'pointer', padding: 2, display: 'flex' }}><X size={18} /></button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {unreadMsgs > 0 && (
                      <div onClick={() => { navigate('/student/messages'); setShowNotif(false); }} style={{ padding: '10px', background: '#f5f5f5', borderRadius: '6px', fontSize: '0.85rem', color: '#333', cursor: 'pointer', borderLeft: '3px solid #ec4899' }}>
                        You have {unreadMsgs} unread message{unreadMsgs > 1 ? 's' : ''}.
                      </div>
                    )}
                    {sysNotifs.map(n => (
                      <div key={n.id} onClick={() => handleNotifClick(n)} style={{ padding: '10px', background: n.readBy?.includes(user.uid) ? '#fff' : '#f0fdf4', borderRadius: '6px', fontSize: '0.85rem', color: '#333', cursor: 'pointer', border: '1px solid #eee' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                          <strong style={{ color: '#111' }}>{n.title}</strong>
                          {!n.readBy?.includes(user.uid) && <span style={{ flexShrink: 0, color: '#168442', fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.04em' }}>NEW</span>}
                        </div>
                        <span style={{ color: '#555', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.message}</span>
                        <span style={{ fontSize: '0.7rem', color: '#888', marginTop: '4px', display: 'block' }}>{new Date(n.createdAt?.toMillis() || Date.now()).toLocaleDateString()}</span>
                      </div>
                    ))}
                    {totalBadgeCount === 0 && sysNotifs.length === 0 && (
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#666', textAlign: 'center', padding: '10px 0' }}>You're all caught up!</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="topbar-profile">
              <div className="avatar-circle" style={{ background: user?.photoURL ? 'none' : 'linear-gradient(135deg, #F72568, #c4175b)', border: user?.photoURL ? '1px solid #ddd' : 'none', overflow: 'hidden' }}>
                {user?.photoURL ? <img src={user.photoURL} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : user.avatar}
              </div>
              <div className="profile-info">
                <span className="profile-name">{user.name}</span>
                <span className="profile-role">{user.year} {user.department}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content" ref={contentRef}>
          <Outlet />
          <AIAssistant />
        </div>
      </main>
    </div>
  );
}
