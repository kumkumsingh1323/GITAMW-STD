import { useState, useEffect } from 'react';
import {
  Calendar, CheckCircle, AlertCircle, FileText, Download,
  TrendingUp, TrendingDown, Minus, BarChart2, Award, Clock
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { matchesStudentAudience } from '../../utils/studentAudience';

export default function Attendance() {
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [resources, setResources] = useState([]);
  const [myRecords, setMyRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;

    // Fetch published attendance files for this student's class
    const qFiles = query(collection(db, 'attendance_files'));
    const unsubFiles = onSnapshot(qFiles, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data = data.filter(f => matchesStudentAudience(f, user));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setFiles(data);
    });

    const qResources = query(collection(db, 'uploads'), where('category', '==', 'attendance'));
    const unsubResources = onSnapshot(qResources, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data = data.filter(item => matchesStudentAudience(item, user));
      data.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setResources(data);
    }, (error) => console.error('Failed to load published attendance resources:', error));

    // Fetch auto-populated attendance records matching this student's Roll No
    if (!user.rollNo) {
      setLoading(false);
      return () => { unsubFiles(); unsubResources(); };
    }

    const rollNo = String(user.rollNo || '').trim().toUpperCase();
    const qRecords = query(
      collection(db, 'attendance_records'),
      where('rollNo', '==', rollNo)
    );
    const unsubRecords = onSnapshot(qRecords, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setMyRecords(data);
      setLoading(false);
    });

    return () => { unsubFiles(); unsubResources(); unsubRecords(); };
  }, [user]);

  const overall = myRecords.length > 0
    ? Math.round(myRecords.reduce((a, r) => a + r.percentage, 0) / myRecords.length)
    : null;

  const getStatusColor = (pct) => pct >= 85 ? '#22c55e' : pct >= 75 ? '#f59e0b' : '#ef4444';
  const getStatusBg = (pct) => pct >= 85 ? '#f0fdf4' : pct >= 75 ? '#fefce8' : '#fef2f2';
  const getStatusLabel = (pct) => pct >= 85 ? 'Good Standing' : pct >= 75 ? 'Acceptable' : 'Low – Action Needed';
  const getStatusIcon = (pct) => {
    if (pct >= 85) return <TrendingUp size={16} />;
    if (pct >= 75) return <Minus size={16} />;
    return <TrendingDown size={16} />;
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            <Calendar size={22} style={{ verticalAlign: 'middle', marginRight: 8, color: '#F72568' }} />
            My Attendance
          </h1>
          <p style={{ color: '#888', margin: 0 }}>Auto-synced from faculty uploads · Roll No: <strong>{user?.rollNo || 'Not set'}</strong></p>
        </div>

        {/* Overall Score Badge */}
        {overall !== null && (
          <div style={{
            background: getStatusBg(overall),
            border: `2px solid ${getStatusColor(overall)}22`,
            borderRadius: 16, padding: '1rem 1.5rem', textAlign: 'center', minWidth: 140
          }}>
            <p style={{ fontSize: '0.75rem', color: '#666', textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 4px', fontWeight: 700 }}>Overall</p>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: getStatusColor(overall), lineHeight: 1 }}>{overall}%</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 4, color: getStatusColor(overall), fontSize: '0.78rem', fontWeight: 600 }}>
              {getStatusIcon(overall)} {getStatusLabel(overall)}
            </div>
          </div>
        )}
      </div>

      {/* Roll No Warning */}
      {!user?.rollNo && (
        <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 10, color: '#92400e' }}>
          <AlertCircle size={18} />
          <div>
            <strong>Roll Number not set!</strong> Go to your <a href="/student/profile" style={{ color: '#F72568', fontWeight: 600 }}>Profile</a> and update your Roll No to see auto-synced attendance.
          </div>
        </div>
      )}

      {/* Summary Row */}
      {myRecords.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {[
            { label: 'Months Tracked', val: myRecords.length, color: '#3b82f6', bg: '#eff6ff', icon: <BarChart2 size={20} /> },
            { label: 'Best Month', val: `${Math.max(...myRecords.map(r => r.percentage))}%`, color: '#22c55e', bg: '#f0fdf4', icon: <Award size={20} /> },
            { label: 'Lowest Month', val: `${Math.min(...myRecords.map(r => r.percentage))}%`, color: '#ef4444', bg: '#fef2f2', icon: <TrendingDown size={20} /> },
            { label: 'Last Updated', val: myRecords[0]?.createdAt ? new Date(myRecords[0].createdAt.toMillis()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—', color: '#8b5cf6', bg: '#f3e8ff', icon: <Clock size={20} /> },
          ].map(card => (
            <div key={card.label} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ width: 40, height: 40, borderRadius: 9, background: card.bg, color: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{card.icon}</div>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#888', fontWeight: 600, margin: 0, textTransform: 'uppercase', letterSpacing: 0.5 }}>{card.label}</p>
                <p style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0, color: card.color }}>{card.val}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Auto-synced Attendance Records */}
      <div style={{ background: '#fff', borderRadius: 12, padding: '1.5rem', border: '1px solid #eee', marginBottom: '1.5rem' }}>
        <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#333', display: 'flex', alignItems: 'center', gap: 8 }}>
          <BarChart2 size={18} color="#F72568" /> My Attendance Records
          <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: '#aaa', fontWeight: 400 }}>Auto-synced by faculty</span>
        </h3>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#aaa' }}>Loading your attendance...</div>
        ) : myRecords.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <Calendar size={40} style={{ color: '#ddd', marginBottom: '1rem' }} />
            <p style={{ color: '#aaa', margin: 0 }}>
              {user?.rollNo
                ? 'No attendance records found yet. Faculty will publish sheets and your data will appear here automatically.'
                : 'Set your Roll Number in Profile to see attendance.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {myRecords.map((r, i) => (
              <div key={r.id} style={{
                background: getStatusBg(r.percentage),
                border: `1px solid ${getStatusColor(r.percentage)}22`,
                borderRadius: 12, padding: '1.1rem 1.25rem',
                display: 'flex', alignItems: 'center', gap: '1.25rem',
                animation: `fadeIn 0.4s ease ${i * 0.05}s forwards`, opacity: 0
              }}>
                {/* Status Icon */}
                <div style={{
                  width: 52, height: 52, borderRadius: 12, flexShrink: 0,
                  background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: `0 0 0 3px ${getStatusColor(r.percentage)}33`
                }}>
                  {r.percentage >= 75
                    ? <CheckCircle size={24} color={getStatusColor(r.percentage)} />
                    : <AlertCircle size={24} color={getStatusColor(r.percentage)} />}
                </div>

                {/* Info */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 4 }}>
                    <div>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#222' }}>{r.monthName}</span>
                      {r.uploaderName && <span style={{ fontSize: '0.75rem', color: '#888', marginLeft: 8 }}>by {r.uploaderName}</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 600, background: '#fff', color: getStatusColor(r.percentage), border: `1px solid ${getStatusColor(r.percentage)}44` }}>
                        {getStatusIcon(r.percentage)} {getStatusLabel(r.percentage)}
                      </span>
                      <span style={{ fontSize: '1.4rem', fontWeight: 900, color: getStatusColor(r.percentage) }}>{r.percentage}%</span>
                    </div>
                  </div>
                  {/* Progress Bar */}
                  <div style={{ height: 8, background: '#00000010', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      width: `${r.percentage}%`, height: '100%', borderRadius: 4,
                      background: `linear-gradient(90deg, ${getStatusColor(r.percentage)}, ${getStatusColor(r.percentage)}aa)`,
                      transition: 'width 1s ease'
                    }} />
                  </div>
                  {(r.presentDays != null || r.absentDays != null || r.totalWorkingDays != null) && (
                    <p style={{ margin: '6px 0 0', fontSize: '0.78rem', color: '#666' }}>
                      Present: <strong>{r.presentDays ?? '—'}</strong>
                      {'  '}| Absent: <strong>{r.absentDays ?? '—'}</strong>
                      {'  '}| Working days: <strong>{r.totalWorkingDays ?? '—'}</strong>
                    </p>
                  )}
                  {r.percentage < 75 && (
                    <p style={{ margin: '6px 0 0', fontSize: '0.75rem', color: '#ef4444', fontWeight: 500 }}>
                      ⚠️ Below 75% — You may be detained. Contact your class coordinator.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Official Attendance Sheets */}
      <div style={{ background: '#fff', borderRadius: 12, padding: '1.5rem', border: '1px solid #eee' }}>
        <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#333', display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileText size={18} color="#F72568" /> Official Attendance Files
        </h3>
        {files.length === 0 ? (
          <p style={{ color: '#888', margin: 0 }}>No sheets published for your class yet.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
            {files.map(f => (
              <a key={f.id} href={f.fileUrl} target="_blank" rel="noreferrer" style={{
                display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem',
                background: '#f8fafc', borderRadius: 10, textDecoration: 'none', color: '#333',
                border: '1px solid #e2e8f0', transition: 'all 0.2s'
              }}>
                <div style={{ width: 40, height: 40, borderRadius: 9, background: '#FFF7FA', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <FileText size={20} color="#F72568" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.monthName}</div>
                  <div style={{ fontSize: '0.75rem', color: '#888' }}>By {f.uploaderName}</div>
                </div>
                <Download size={16} color="#aaa" style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        )}
      </div>

      <div style={{ background: '#fff', borderRadius: 12, padding: '1.5rem', border: '1px solid #eee', marginTop: '1rem' }}>
        <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem', color: '#333' }}>Attendance Resources & Notices</h3>
        <p style={{ color: '#888', fontSize: '0.82rem', marginBottom: '1rem' }}>Files and links published for your class.</p>
        {resources.length === 0 ? (
          <p style={{ color: '#888', margin: 0 }}>No attendance resources have been published for your class.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {resources.map((resource) => (
              <div key={resource.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.9rem 1rem', border: '1px solid #eee', borderRadius: 10, flexWrap: 'wrap' }}>
                <div>
                  <strong>{resource.title}</strong>
                  {resource.description && <p style={{ color: '#777', fontSize: '0.82rem', margin: '0.25rem 0 0' }}>{resource.description}</p>}
                </div>
                <a href={resource.contentUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#F72568', fontWeight: 700, fontSize: '0.82rem' }}>
                  <Download size={15} /> {resource.contentType === 'file' ? 'Open file' : 'Open link'}
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
