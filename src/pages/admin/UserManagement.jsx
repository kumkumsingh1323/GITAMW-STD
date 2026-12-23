import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, onSnapshot, deleteDoc, doc, query, getDocs, writeBatch } from 'firebase/firestore';
import { Users, Trash2, Search, GraduationCap, User, AlertCircle, Shield } from 'lucide-react';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [filterRole, setFilterRole] = useState('All');
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // user object to confirm
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    const qAttempts = query(collection(db, 'registration_attempts'));
    const unsubAttempts = onSnapshot(qAttempts, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => {
        const at = a.timestamp ? (typeof a.timestamp === 'string' ? new Date(a.timestamp).getTime() : a.timestamp.toMillis?.() || 0) : 0;
        const bt = b.timestamp ? (typeof b.timestamp === 'string' ? new Date(b.timestamp).getTime() : b.timestamp.toMillis?.() || 0) : 0;
        return bt - at;
      });
      setAttempts(data);
    });

    const q = query(collection(db, 'users'));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort by createdAt descending
      data.sort((a, b) => {
        const at = a.createdAt ? (typeof a.createdAt === 'string' ? new Date(a.createdAt).getTime() : a.createdAt.toMillis?.() || 0) : 0;
        const bt = b.createdAt ? (typeof b.createdAt === 'string' ? new Date(b.createdAt).getTime() : b.createdAt.toMillis?.() || 0) : 0;
        return bt - at;
      });
      setUsers(data);
      setLoading(false);
    });
    return () => {
      unsub();
      unsubAttempts();
    };
  }, []);

  const handleDelete = async (user) => {
    setDeletingId(user.id);
    try {
      await deleteDoc(doc(db, 'users', user.id));
      setConfirmDelete(null);
    } catch (err) {
      alert('Failed to delete user: ' + err.message);
    }
    setDeletingId(null);
  };

  const handleResetProfiles = async () => {
    setResetting(true);
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const attemptsSnap = await getDocs(collection(db, 'registration_attempts'));
      const batch = writeBatch(db);

      usersSnap.docs.forEach((userDoc) => {
        if (userDoc.data().role !== 'admin') {
          batch.delete(userDoc.ref);
        }
      });
      attemptsSnap.docs.forEach((attemptDoc) => {
        batch.delete(attemptDoc.ref);
      });

      await batch.commit();
      setConfirmReset(false);
    } catch (err) {
      alert('Failed to reset profiles: ' + err.message);
    }
    setResetting(false);
  };

  const filtered = users.filter(u => {
    const role = (u.role || '').toLowerCase();
    if (filterRole !== 'All' && role !== filterRole.toLowerCase()) return false;
    if (searchQ) {
      const q = searchQ.toLowerCase();
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const studentCount = users.filter(u => u.role === 'student').length;
  const facultyCount = users.filter(u => u.role === 'faculty').length;

  const timeAgo = (val) => {
    if (!val) return '—';
    const ms = typeof val === 'string' ? new Date(val).getTime() : val.toMillis?.() || 0;
    const diff = Date.now() - ms;
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  const getRoleStyle = (role) => {
    if (role === 'student') return { bg: '#eff6ff', color: '#3b82f6' };
    if (role === 'faculty') return { bg: '#f0fdf4', color: '#22c55e' };
    return { bg: '#FFF7FA', color: '#F72568' };
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              <Users size={22} style={{ verticalAlign: 'middle', marginRight: 8, color: '#F72568' }} />
              User Management
            </h1>
            <p style={{ color: '#888', margin: 0 }}>View and delete fake or unwanted student/faculty accounts.</p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            disabled={resetting}
            style={{
              border: '1px solid #fecaca',
              borderRadius: 8,
              background: '#fef2f2',
              color: '#dc2626',
              padding: '0.65rem 1rem',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.85rem',
            }}
          >
            Reset Student & Faculty Data
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Users', val: users.length, color: '#F72568', bg: '#FFF7FA', icon: <Users size={20} /> },
          { label: 'Students', val: studentCount, color: '#3b82f6', bg: '#eff6ff', icon: <GraduationCap size={20} /> },
          { label: 'Faculty', val: facultyCount, color: '#22c55e', bg: '#f0fdf4', icon: <User size={20} /> },
        ].map(card => (
          <div key={card.label} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 42, height: 42, borderRadius: 9, background: card.bg, color: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{card.icon}</div>
            <div>
              <p style={{ fontSize: '0.72rem', color: '#888', fontWeight: 600, margin: 0, textTransform: 'uppercase' }}>{card.label}</p>
              <p style={{ fontSize: '1.4rem', fontWeight: 800, margin: 0, color: card.color }}>{card.val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: '#fff', borderRadius: 12, padding: '1.25rem', border: '1px solid #eee', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f5f5f5', borderRadius: 8, padding: '0.6rem 1rem', flex: '1 1 200px' }}>
            <Search size={16} color="#aaa" />
            <input
              type="text"
              placeholder="Search by name, email or department..."
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              style={{ border: 'none', background: 'none', outline: 'none', fontSize: '0.9rem', color: '#333', width: '100%' }}
            />
          </div>
          <select
            value={filterRole}
            onChange={e => setFilterRole(e.target.value)}
            style={{ padding: '0.6rem 1rem', border: '1px solid #eee', borderRadius: 8, fontSize: '0.85rem', background: '#fff', color: '#555' }}
          >
            <option value="All">All Roles</option>
            <option value="student">Students</option>
            <option value="faculty">Faculty</option>
          </select>
        </div>
      </div>

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '2rem', maxWidth: 400, width: '100%', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <AlertCircle size={28} color="#ef4444" />
            </div>
            <h3 style={{ fontWeight: 800, marginBottom: '0.5rem', color: '#111' }}>Delete User?</h3>
            <p style={{ color: '#666', marginBottom: '0.25rem', fontSize: '0.9rem' }}>
              <strong>{confirmDelete.name}</strong>
            </p>
            <p style={{ color: '#888', marginBottom: '1.5rem', fontSize: '0.82rem' }}>{confirmDelete.email}</p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setConfirmDelete(null)}
                style={{ flex: 1, padding: '0.75rem', border: '1px solid #eee', borderRadius: 8, background: '#fff', cursor: 'pointer', fontWeight: 600, color: '#555' }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                disabled={deletingId === confirmDelete.id}
                style={{ flex: 1, padding: '0.75rem', border: 'none', borderRadius: 8, background: 'linear-gradient(135deg,#ef4444,#dc2626)', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
              >
                {deletingId === confirmDelete.id ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmReset && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#fff', borderRadius: 16, padding: '2rem', maxWidth: 440, width: '100%', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <AlertCircle size={28} color="#ef4444" />
            </div>
            <h3 style={{ fontWeight: 800, marginBottom: '0.5rem', color: '#111' }}>Reset Registered Profiles?</h3>
            <p style={{ color: '#666', marginBottom: '1.5rem', fontSize: '0.88rem' }}>
              This deletes all student and faculty profiles and clears registration history. Admin profiles remain.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setConfirmReset(false)}
                style={{ flex: 1, padding: '0.75rem', border: '1px solid #eee', borderRadius: 8, background: '#fff', cursor: 'pointer', fontWeight: 600, color: '#555' }}
              >
                Cancel
              </button>
              <button
                onClick={handleResetProfiles}
                disabled={resetting}
                style={{ flex: 1, padding: '0.75rem', border: 'none', borderRadius: 8, background: 'linear-gradient(135deg,#ef4444,#dc2626)', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
              >
                {resetting ? 'Resetting...' : 'Yes, Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* User Table */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #eee', overflow: 'hidden' }}>
        {/* Table Header */}
        <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 2.5fr 1fr 1.2fr 1fr 80px', padding: '0.75rem 1.25rem', background: '#fafafa', borderBottom: '1px solid #f0f0f0', fontSize: '0.75rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <span>Name</span>
          <span>Email</span>
          <span>Role</span>
          <span>Department</span>
          <span>Joined</span>
          <span>Action</span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#aaa' }}>Loading users...</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: '#aaa' }}>No users found.</div>
        ) : (
          filtered.map((u) => {
            const roleStyle = getRoleStyle(u.role);
            return (
              <div
                key={u.id}
                style={{ display: 'grid', gridTemplateColumns: '2.5fr 2.5fr 1fr 1.2fr 1fr 80px', padding: '0.9rem 1.25rem', borderBottom: '1px solid #fafafa', alignItems: 'center', transition: 'background 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: roleStyle.bg, color: roleStyle.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0 }}>
                    {(u.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span style={{ fontWeight: 600, color: '#111', fontSize: '0.88rem' }}>{u.name || '—'}</span>
                </div>
                <span style={{ fontSize: '0.82rem', color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</span>
                <span>
                  <span style={{ padding: '3px 10px', borderRadius: 6, fontSize: '0.73rem', fontWeight: 700, background: roleStyle.bg, color: roleStyle.color }}>
                    {(u.role || '—').charAt(0).toUpperCase() + (u.role || '').slice(1)}
                  </span>
                </span>
                <span style={{ fontSize: '0.82rem', color: '#666' }}>{u.department || '—'}</span>
                <span style={{ fontSize: '0.78rem', color: '#aaa' }}>{timeAgo(u.createdAt)}</span>
                <div>
                  {u.role === 'admin' ? (
                    <Shield size={16} color="#aaa" title="Admin cannot be deleted" />
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(u)}
                      title="Delete user"
                      style={{ background: '#fef2f2', color: '#ef4444', border: 'none', padding: '6px 10px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600, fontSize: '0.8rem' }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <p style={{ fontSize: '0.78rem', color: '#aaa', marginTop: '0.75rem', textAlign: 'center', marginBottom: '2rem' }}>
        ⚠️ This app reset removes Firestore profile data and registration history. Firebase Authentication accounts may remain and require deletion from Firebase Console.
      </p>

      {/* Registration Attempts Table */}
      <div style={{ marginBottom: '1.5rem', marginTop: '2rem' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.25rem', color: '#111' }}>
          <AlertCircle size={20} style={{ verticalAlign: 'middle', marginRight: 8, color: '#f59e0b' }} />
          Unverified / Suspicious Registrations
        </h2>
        <p style={{ color: '#888', margin: 0, marginBottom: '1rem', fontSize: '0.9rem' }}>Monitor incomplete signups, wrong secrets, or failed OTPs.</p>
      </div>

      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #eee', overflow: 'hidden', marginBottom: '3rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr 1.5fr', padding: '0.75rem 1.25rem', background: '#fafafa', borderBottom: '1px solid #f0f0f0', fontSize: '0.75rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          <span>Name</span>
          <span>Email</span>
          <span>Role</span>
          <span>Roll No</span>
          <span>Time</span>
          <span>Status</span>
        </div>
        
        {attempts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#aaa' }}>No recent registration attempts.</div>
        ) : (
          attempts.map(att => (
            <div key={att.id} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 1fr 1fr 1.5fr', padding: '0.9rem 1.25rem', borderBottom: '1px solid #fafafa', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, color: '#111', fontSize: '0.88rem' }}>{att.name || '—'}</span>
              <span style={{ fontSize: '0.82rem', color: '#555', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.email || '—'}</span>
              <span style={{ fontSize: '0.82rem', color: '#555' }}>{(att.role || '—').charAt(0).toUpperCase() + (att.role || '').slice(1)}</span>
              <span style={{ fontSize: '0.82rem', color: '#555' }}>{att.rollNo || '—'}</span>
              <span style={{ fontSize: '0.78rem', color: '#aaa' }}>{timeAgo(att.timestamp)}</span>
              <span style={{ 
                fontSize: '0.75rem', fontWeight: 700, padding: '4px 8px', borderRadius: 6, width: 'fit-content',
                background: att.status === 'Verified' ? '#dcfce7' : att.status === 'Pending Verification' ? '#fef3c7' : '#fee2e2',
                color: att.status === 'Verified' ? '#166534' : att.status === 'Pending Verification' ? '#92400e' : '#991b1b'
              }}>
                {att.status || 'Unknown'}
              </span>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
