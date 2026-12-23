import { useEffect, useMemo, useState } from 'react';
import { Award, BarChart2, BookOpen, Download, TrendingUp } from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../auth/AuthContext';
import { matchesStudentAudience } from '../../utils/studentAudience';

export default function Performance() {
  const { user } = useAuth();
  const audienceUser = useMemo(() => ({
    year: user?.year,
    department: user?.department,
    semester: user?.semester,
    section: user?.section,
  }), [user?.year, user?.department, user?.semester, user?.section]);
  const [records, setRecords] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.rollNo) {
      setLoading(false);
      return undefined;
    }
    const marksQuery = query(
      collection(db, 'marks_records'),
      where('rollNo', '==', String(user.rollNo).trim().toUpperCase())
    );
    return onSnapshot(marksQuery, (snapshot) => {
      const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setRecords(items);
      setLoading(false);
    }, () => setLoading(false));
  }, [user?.rollNo]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const resourceQuery = query(collection(db, 'uploads'), where('category', '==', 'marks'));
    return onSnapshot(resourceQuery, (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .filter((item) => matchesStudentAudience(item, audienceUser));
      items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setResources(items);
    }, (error) => console.error('Failed to load published marks resources:', error));
  }, [user?.uid, audienceUser]);

  const average = records.length
    ? Math.round(records.reduce((sum, record) => sum + Number(record.percentage || 0), 0) / records.length)
    : null;
  const highest = records.length ? Math.max(...records.map((record) => Number(record.percentage || 0))) : null;
  const backlogs = records.filter((record) => Number(record.percentage) < 40).length;

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
        <BarChart2 size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />Marks & Performance
      </h1>
      <p style={{ color: '#888', marginBottom: '1.5rem' }}>Only marks published for your roll number are shown.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: 12, border: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: 48, height: 48, borderRadius: 10, background: '#eff6ff', color: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingUp size={24} /></div>
          <div><p style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600 }}>Average Percentage</p><h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{average === null ? 'N/A' : `${average}%`}</h3></div>
        </div>
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: 12, border: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: 48, height: 48, borderRadius: 10, background: '#f0fdf4', color: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Award size={24} /></div>
          <div><p style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600 }}>Highest Score</p><h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{highest === null ? 'N/A' : `${highest}%`}</h3></div>
        </div>
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: 12, border: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: 48, height: 48, borderRadius: 10, background: '#fef2f2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BookOpen size={24} /></div>
          <div><p style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600 }}>Low-Score Records</p><h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{backlogs}</h3></div>
        </div>
      </div>

      <div style={{ background: '#fff', border: '1px solid #eee', borderRadius: 12, padding: '1.25rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Published Marks</h3>
        {loading ? (
          <p style={{ color: '#888' }}>Loading your marks...</p>
        ) : records.length === 0 ? (
          <p style={{ color: '#888' }}>No marks have been published for your roll number yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {records.map((record) => {
              const percentage = Number(record.percentage || 0);
              const color = percentage >= 75 ? '#16a34a' : percentage >= 40 ? '#d97706' : '#dc2626';
              return (
                <div key={record.id} style={{ border: '1px solid #eee', borderRadius: 10, padding: '1rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                  <div>
                    <strong>{record.examName || 'Exam'}</strong>
                    <div style={{ color: '#888', fontSize: '0.82rem', marginTop: 4 }}>{record.subject || 'Subject'}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ color, fontSize: '1.1rem' }}>{record.marks} / {record.totalMarks} ({percentage}%)</strong>
                    <div style={{ color: '#888', fontSize: '0.75rem', marginTop: 4 }}>Published by {record.uploaderName || 'Faculty'}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ background: '#fff', border: '1px solid #eee', borderRadius: 12, padding: '1.25rem', marginTop: '1rem' }}>
        <h3 style={{ marginBottom: '0.35rem' }}>Marks Resources & Notices</h3>
        <p style={{ color: '#888', fontSize: '0.82rem', marginBottom: '1rem' }}>Files and links published for your class.</p>
        {resources.length === 0 ? (
          <p style={{ color: '#888', margin: 0 }}>No marks resources have been published for your class.</p>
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
