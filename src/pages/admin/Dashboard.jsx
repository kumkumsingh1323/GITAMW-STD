import { Users, GraduationCap, PartyPopper, Briefcase, Upload, Award, Trash2, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import AcademicAnalytics from '../../components/AcademicAnalytics';

const DEPT_COLORS = {
  CSE: '#F72568', ECE: '#8b5cf6', EEE: '#f59e0b',
  'AI&ML': '#3b82f6', 'H&S': '#10b981',
};

export default function AdminDashboard() {
  const [counts, setCounts] = useState({ students: 0, faculty: 0, events: 0, totalUploads: 0 });
  const [deptData, setDeptData] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    // 1. Users — build dept chart + registered list
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      let stCount = 0, facCount = 0;
      const deptMap = {};
      const users = [];

      console.log('Total user docs found:', snap.size);

      snap.forEach(doc => {
        const d = doc.data();
        console.log('User doc:', d.email, d.role);
        const role = (d.role || '').toLowerCase();
        // createdAt may be a string ISO or a Firestore Timestamp
        const timeMs = d.createdAt
          ? (typeof d.createdAt === 'string'
            ? new Date(d.createdAt).getTime()
            : d.createdAt.toMillis?.() || 0)
          : 0;

        if (role === 'student') {
          stCount++;
          const dept = d.department || 'Unknown';
          deptMap[dept] = (deptMap[dept] || 0) + 1;
          users.push({ id: doc.id, email: d.email, name: d.name, role: 'Student', dept, rollNo: d.rollNo, time: timeMs });
        }
        if (role === 'faculty') {
          facCount++;
          users.push({ id: doc.id, email: d.email, name: d.name, role: 'Faculty', dept: d.department || '—', time: timeMs });
        }
      });

      setCounts(prev => ({ ...prev, students: stCount, faculty: facCount }));
      setDeptData(Object.entries(deptMap).map(([name, students]) => ({ name, students })));
      setRegisteredUsers(users.sort((a, b) => b.time - a.time));

      // Add new users to recent activity
      const recentUsersActivity = users.map(u => ({
        id: u.id,
        type: 'user_joined',
        email: u.email,
        action: `registered as a new ${u.role}`,
        title: '',
        time: u.time
      }));
      setRecentActivity(prev => {
        const merged = [...prev.filter(p => p.type !== 'user_joined'), ...recentUsersActivity];
        return merged.sort((a, b) => b.time - a.time).slice(0, 15);
      });
    }, (err) => {
      console.error('Error fetching users:', err);
    });

    // 2. Uploads
    const unsubUploads = onSnapshot(collection(db, 'uploads'), (snap) => {
      let eventCount = 0;
      const recent = [];
      snap.forEach(doc => {
        const data = doc.data();
        if (data.category === 'events') eventCount++;
        recent.push({
          id: doc.id, type: 'upload',
          email: data.uploaderEmail || 'Unknown',
          action: `uploaded a ${data.category}`,
          title: data.title,
          time: data.createdAt?.toMillis() || 0
        });
      });
      setCounts(prev => ({ ...prev, events: eventCount, totalUploads: snap.size }));
      setRecentActivity(prev => {
        const merged = [...prev.filter(p => p.type !== 'upload'), ...recent];
        return merged.sort((a, b) => b.time - a.time).slice(0, 10);
      });
    });

    // 3. Certificates
    const unsubCerts = onSnapshot(collection(db, 'certificates'), (snap) => {
      const recent = [];
      snap.forEach(doc => {
        const data = doc.data();
        recent.push({
          id: doc.id, type: 'certificate',
          email: data.studentEmail || 'Unknown',
          action: `earned a certificate:`,
          title: data.title,
          time: data.createdAt?.toMillis() || 0
        });
      });
      setRecentActivity(prev => {
        const merged = [...prev.filter(p => p.type !== 'certificate'), ...recent];
        return merged.sort((a, b) => b.time - a.time).slice(0, 10);
      });
    });

    return () => { unsubUsers(); unsubUploads(); unsubCerts(); };
  }, []);

  const timeAgo = (ms) => {
    if (!ms) return '';
    const diff = Date.now() - ms;
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  const handleDeleteUser = async (user) => {
    setDeletingId(user.id);
    try {
      await deleteDoc(doc(db, 'users', user.id));
      setConfirmDelete(null);
    } catch (err) {
      alert('Failed to delete: ' + err.message);
    }
    setDeletingId(null);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '2rem', maxWidth: 380, width: '100%', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <AlertCircle size={26} color="#ef4444" />
            </div>
            <h3 style={{ fontWeight: 800, marginBottom: '0.4rem', color: '#111' }}>Delete this user?</h3>
            <p style={{ color: '#555', marginBottom: '0.2rem', fontWeight: 600 }}>{confirmDelete.name}</p>
            <p style={{ color: '#888', marginBottom: '1.5rem', fontSize: '0.82rem' }}>{confirmDelete.email}</p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={() => setConfirmDelete(null)} style={{ flex: 1, padding: '0.7rem', border: '1px solid #eee', borderRadius: 8, background: '#fff', cursor: 'pointer', fontWeight: 600, color: '#555' }}>Cancel</button>
              <button onClick={() => handleDeleteUser(confirmDelete)} disabled={deletingId === confirmDelete.id} style={{ flex: 1, padding: '0.7rem', border: 'none', borderRadius: 8, background: 'linear-gradient(135deg,#ef4444,#dc2626)', color: '#fff', cursor: 'pointer', fontWeight: 700 }}>
                {deletingId === confirmDelete.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>System Overview</h1>
        <p style={{ color: '#888' }}>High-level statistics and analytics</p>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total Students', val: counts.students, icon: <Users size={24} />, bg: '#eff6ff', color: '#3b82f6' },
          { label: 'Total Faculty', val: counts.faculty, icon: <GraduationCap size={24} />, bg: '#f0fdf4', color: '#22c55e' },
          { label: 'Total Events', val: counts.events, icon: <PartyPopper size={24} />, bg: '#FFF7FA', color: '#F72568' },
          { label: 'Total Uploads', val: counts.totalUploads, icon: <Briefcase size={24} />, bg: '#f3e8ff', color: '#8b5cf6' },
        ].map(s => (
          <div key={s.label} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }} className="hover-lift">
            <div style={{ width: 48, height: 48, borderRadius: 10, background: s.bg, color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.icon}</div>
            <div><p style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600 }}>{s.label}</p><h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{s.val}</h3></div>
          </div>
        ))}
      </div>

      <AcademicAnalytics
        scope="admin"
        students={registeredUsers.filter(user => user.role === 'Student')}
      />

      {/* Department Chart + Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Dept Chart */}
        <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.5rem' }}>Department Wise Enrollment</h3>
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={deptData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#888' }} />
                <YAxis tick={{ fontSize: 12, fill: '#888' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                <Bar dataKey="students" fill="#F72568" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontStyle: 'italic' }}>
              No students registered yet
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.5rem' }}>Recent System Activity</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: 260, overflowY: 'auto' }}>
            {recentActivity.length > 0 ? recentActivity.map(a => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', padding: '0.75rem', background: '#fafafa', borderRadius: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: a.type === 'certificate' ? '#FFF7FA' : a.type === 'user_joined' ? '#f0fdf4' : '#eff6ff', color: a.type === 'certificate' ? '#F72568' : a.type === 'user_joined' ? '#22c55e' : '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {a.type === 'certificate' ? <Award size={16} /> : a.type === 'user_joined' ? <Users size={16} /> : <Upload size={16} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.82rem', color: '#333', fontWeight: 600, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.email}</p>
                  <p style={{ fontSize: '0.78rem', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.action} <span style={{ color: '#555', fontWeight: 500 }}>{a.title}</span></p>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#bbb', flexShrink: 0 }}>{timeAgo(a.time)}</span>
              </div>
            )) : (
              <p style={{ color: '#aaa', fontStyle: 'italic', textAlign: 'center', marginTop: '2rem' }}>No recent activity to display.</p>
            )}
          </div>
        </div>
      </div>

      {/* Registered Users Table */}
      <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem' }}>Registered Users</h3>
        {registeredUsers.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f0f0f0' }}>
                  {['Name', 'Email', 'Role', 'Department', 'Registered', 'Action'].map(h => (
                    <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#888', fontWeight: 700, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {registeredUsers.map((u, i) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid #f5f5f5', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                    <td style={{ padding: '10px 14px', fontWeight: 600, color: '#111' }}>{u.name || '—'}</td>
                    <td style={{ padding: '10px 14px', color: '#555' }}>{u.email}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ padding: '3px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600, background: u.role === 'Student' ? '#eff6ff' : '#f0fdf4', color: u.role === 'Student' ? '#3b82f6' : '#22c55e' }}>{u.role}</span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#666' }}>{u.dept}</td>
                    <td style={{ padding: '10px 14px', color: '#aaa', fontSize: '0.78rem' }}>{timeAgo(u.time)}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <button
                        onClick={() => setConfirmDelete(u)}
                        style={{ display: 'flex', alignItems: 'center', gap: 5, background: '#fef2f2', color: '#ef4444', border: 'none', padding: '5px 10px', borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontSize: '0.78rem' }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: '#aaa', textAlign: 'center', padding: '2rem', fontStyle: 'italic' }}>No users registered yet.</p>
        )}
      </div>
    </div>
  );
}
