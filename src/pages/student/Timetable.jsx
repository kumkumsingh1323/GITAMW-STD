import { useState, useEffect } from 'react';
import { Clock, Loader2 } from 'lucide-react';
import { db } from '../../firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useAuth } from '../../auth/AuthContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DEFAULT_TIMES = ['09:00', '10:00', '11:00', '12:00', '01:00', '02:00', '03:00', '04:00'];

const INITIAL_SCHEDULE = {
  Monday: Array(8).fill(''),
  Tuesday: Array(8).fill(''),
  Wednesday: Array(8).fill(''),
  Thursday: Array(8).fill(''),
  Friday: Array(8).fill(''),
  Saturday: Array(8).fill(''),
};

const getColor = (subject) => {
  if (!subject || subject === '-' || subject === 'Break') return '';
  const colors = { 'Data Structures': '#3b82f6', 'OS': '#8b5cf6', 'DBMS': '#f59e0b', 'AI & ML': '#F72568', 'AI Lab': '#F72568',
    'OS Lab': '#8b5cf6', 'DBMS Lab': '#f59e0b', 'Mini Project': '#06b6d4', 'Seminar': '#ec4899',
    'Sports': '#22c55e', 'Library': '#64748b', 'Remedial': '#f97316' };
  return colors[subject] || '#888';
};

export default function Timetable() {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState(INITIAL_SCHEDULE);
  const [times, setTimes] = useState(DEFAULT_TIMES);
  const [loading, setLoading] = useState(true);

  // Default section to 'A' for now since user model might not have it
  const section = 'A';
  const docId = user ? `${user.year}_${user.department}_${section}` : '';

  useEffect(() => {
    if (!docId) return;
    const fetchTimetable = async () => {
      try {
        const docRef = doc(db, 'timetables', docId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          setSchedule(data.schedule);
          setTimes(data.times || DEFAULT_TIMES);
        }
      } catch (error) {
        console.error('Error fetching timetable:', error);
      }
      setLoading(false);
    };
    fetchTimetable();
  }, [docId]);

  if (loading) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#888' }}>
        <Loader2 className="animate-spin" size={24} style={{ margin: '0 auto 1rem' }} /> Loading timetable...
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}><Clock size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />Weekly Timetable</h1>
      <p style={{ color: '#888', marginBottom: '1.5rem' }}>{user?.year} Year {user?.department} - Section {section}</p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, background: '#fff', borderRadius: 14, border: '1px solid #f0f0f0', overflow: 'hidden' }}>
          <thead>
            <tr>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', fontWeight: 700, color: '#888', borderBottom: '1px solid #f0f0f0', background: '#fafafa' }}>Day</th>
              {times.map((t, i) => <th key={i} style={{ padding: '12px 16px', textAlign: 'center', fontSize: '0.82rem', fontWeight: 700, color: '#888', borderBottom: '1px solid #f0f0f0', background: '#fafafa' }}>{t}</th>)}
            </tr>
          </thead>
          <tbody>
            {DAYS.map(day => (
              <tr key={day}>
                <td style={{ padding: '12px 16px', fontWeight: 700, fontSize: '0.9rem', color: '#111', borderBottom: '1px solid #f5f5f5' }}>{day}</td>
                {schedule[day].map((subj, i) => (
                  <td key={i} style={{ padding: '8px', textAlign: 'center', borderBottom: '1px solid #f5f5f5' }}>
                    {subj && subj !== '-' ? (
                      <span style={{
                        display: 'inline-block', padding: '6px 12px', borderRadius: 8, fontSize: '0.78rem', fontWeight: 600,
                        background: subj === 'Break' ? '#f5f5f5' : getColor(subj) + '12',
                        color: subj === 'Break' ? '#bbb' : getColor(subj),
                        border: subj === 'Break' ? 'none' : `1px solid ${getColor(subj)}25`,
                      }}>{subj}</span>
                    ) : <span style={{ color: '#ddd' }}>—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
