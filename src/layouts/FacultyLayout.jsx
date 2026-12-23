import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  GraduationCap, Search, Bell, LogOut, X,
  Home, Users, Book, BarChart2, Clock, Briefcase, Rocket,
  Calendar, File, PartyPopper, Award, Settings, User, MessageSquare
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useEffect, useRef, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';
import AIAssistant from '../components/AIAssistant';
import EventsTicker from '../components/EventsTicker';
import './StudentLayout.css'; // Reusing the same CSS for layouts

export default function FacultyLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, showWelcome } = useAuth();
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [sysNotifs, setSysNotifs] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const notifContainerRef = useRef(null);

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
    if (!user?.uid) return;
    const convRef = collection(db, 'conversations');
    const q = query(convRef, where('participants', 'array-contains', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const total = snap.docs.reduce((s, d) => s + (d.data().unreadBy?.[user.uid] || 0), 0);
      setUnreadMsgs(total);
    });

    const notifRef = collection(db, 'notifications');
    const unsubNotif = onSnapshot(notifRef, (snap) => {
      let allNotifs = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((notif) => notif.targetRole !== 'student');
      allNotifs.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setSysNotifs(allNotifs.slice(0, 10)); // just show latest 10
    });

    return () => {
      unsub();
      unsubNotif();
    };
  }, [user?.uid]);

  // Clear badge when visiting the corresponding page
  useEffect(() => {
    if (!user?.uid || sysNotifs.length === 0) return;
    // For faculty, we need to replace /student/ with /faculty/ to check matching link
    const unreadOnCurrentPage = sysNotifs.filter(n => {
      if(n.readBy?.includes(user.uid)) return false;
      if(!n.link) return false;
      const facultyLink = n.link.replace('/student/', '/faculty/');
      return facultyLink === location.pathname;
    });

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

  const handleNotifClick = async (notif) => {
    setShowNotif(false);
    if (!notif.readBy?.includes(user.uid)) {
      await updateDoc(doc(db, 'notifications', notif.id), {
        readBy: arrayUnion(user.uid)
      });
    }
    if (notif.link) {
      const link = notif.link.replace('/student/', '/faculty/');
      navigate(link);
    }
  };

  if (!user || user.role !== 'faculty') {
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
    { name: 'Dashboard', icon: Home, path: '/faculty' },
    { name: 'Timetable', icon: Clock, path: '/faculty/timetable' },
    { name: 'Attendance', icon: Calendar, path: '/faculty/attendance' },
    { name: 'Marks', icon: BarChart2, path: '/faculty/marks' },
    { name: 'Assignments', icon: File, path: '/faculty/assignments' },
    { name: 'Study Materials', icon: Book, path: '/faculty/materials' },
    { name: 'Events', icon: PartyPopper, path: '/faculty/events' },
    { name: 'Hackathons', icon: Rocket, path: '/faculty/hackathons' },
    { name: 'Internships', icon: Briefcase, path: '/faculty/internships' },
    { name: 'Messages', icon: MessageSquare, path: '/faculty/messages', badge: unreadMsgs },
    { name: 'Profile', icon: User, path: '/faculty/profile' },
    { name: 'Settings', icon: Settings, path: '/faculty/settings' }
  ];

  return (
    <div className="dashboard-layout">
      {showWelcome && (
        <div className="welcome-overlay">
          <div className="welcome-content animate-scale-in">
            <h1>Successfully Logged In! 🙏</h1>
            <p>Welcome, {user.name} — ready to guide and inspire today?</p>
          </div>
        </div>
      )}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <GraduationCap size={26} color="#F72568" />
          <span>GITMW</span>
        </div>
        <nav className="sidebar-nav">
          {sidebarLinks.map((link) => (
            <NavLink key={link.name} to={link.path} end={link.path === '/faculty'} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <link.icon size={18} /><span>{link.name}</span>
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
        <button className="sidebar-logout" onClick={handleLogout}><LogOut size={18} /><span>Logout</span></button>
      </aside>
      <main className="dashboard-main">
        <EventsTicker user={user} />
        <header className="topbar">
          <div className="search-box">
            <Search size={18} color="#aaa" />
            <input
              type="text"
              placeholder="Search faculty portal..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={handleSearch}
              aria-label="Search faculty portal"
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
                      <div onClick={() => { navigate('/faculty/messages'); setShowNotif(false); }} style={{ padding: '10px', background: '#f5f5f5', borderRadius: '6px', fontSize: '0.85rem', color: '#333', cursor: 'pointer', borderLeft: '3px solid #ec4899' }}>
                        You have {unreadMsgs} unread message{unreadMsgs > 1 ? 's' : ''}.
                      </div>
                    )}
                    {sysNotifs.map(n => (
                      <div key={n.id} onClick={() => handleNotifClick(n)} style={{ padding: '10px', background: n.readBy?.includes(user.uid) ? '#fff' : '#f0fdf4', borderRadius: '6px', fontSize: '0.85rem', color: '#333', cursor: 'pointer', border: '1px solid #eee' }}>
                        <strong style={{ display: 'block', color: '#111', marginBottom: '2px' }}>{n.title}</strong>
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
                <span className="profile-role">Faculty • {user.department}</span>
              </div>
            </div>
          </div>
        </header>
        <div className="dashboard-content">
          <Outlet />
          <AIAssistant />
        </div>
      </main>
    </div>
  );
}
