import { useState, useEffect, useCallback } from 'react';
import { Clock, Save, Loader2, CheckCircle } from 'lucide-react';
import { db } from '../../firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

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

export default function FacultyTimetable() {
  const [targetYear, setTargetYear] = useState('3');
  const [targetBranch, setTargetBranch] = useState('CSE');
  const [section, setSection] = useState('A');

  const [schedule, setSchedule] = useState(INITIAL_SCHEDULE);
  const [times, setTimes] = useState(DEFAULT_TIMES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const docId = `${targetYear}_${targetBranch}_${section}`;

  const fetchTimetable = useCallback(async () => {
    setLoading(true);
    setSuccessMsg('');
    try {
      const docRef = doc(db, 'timetables', docId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data();
        setSchedule(data.schedule);
        setTimes(data.times || DEFAULT_TIMES);
      } else {
        setSchedule(INITIAL_SCHEDULE);
        setTimes(DEFAULT_TIMES);
      }
    } catch (error) {
      console.error('Error fetching timetable:', error);
    }
    setLoading(false);
  }, [docId]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  const handleCellChange = (day, timeIndex, value) => {
    const newSchedule = { ...schedule };
    newSchedule[day] = [...newSchedule[day]];
    newSchedule[day][timeIndex] = value;
    setSchedule(newSchedule);
  };

  const handleTimeChange = (index, value) => {
    const newTimes = [...times];
    newTimes[index] = value;
    setTimes(newTimes);
  };

  const handleSave = async () => {
    setSaving(true);
    setSuccessMsg('');
    try {
      await setDoc(doc(db, 'timetables', docId), {
        schedule,
        times,
        targetYear,
        targetBranch,
        section,
        updatedAt: serverTimestamp()
      });
      setSuccessMsg('Timetable saved successfully!');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (error) {
      console.error('Error saving timetable:', error);
      alert('Failed to save timetable.');
    }
    setSaving(false);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            <Clock size={22} style={{ verticalAlign: 'middle', marginRight: 8, color: '#ec4899' }} />Manage Timetable
          </h1>
          <p style={{ color: '#888' }}>Create and update class schedules</p>
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: 14, padding: '1.5rem', marginBottom: '1.5rem', border: '1px solid #eee' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555', marginBottom: '0.5rem', display: 'block' }}>Year</label>
            <select value={targetYear} onChange={e => setTargetYear(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}>
              <option value="1">1st Year</option>
              <option value="2">2nd Year</option>
              <option value="3">3rd Year</option>
              <option value="4">4th Year</option>
            </select>
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555', marginBottom: '0.5rem', display: 'block' }}>Branch</label>
            <select value={targetBranch} onChange={e => setTargetBranch(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}>
              <option value="CSE">CSE</option>
              <option value="ECE">ECE</option>
              <option value="EEE">EEE</option>
              <option value="AI&ML">AI&ML</option>
              <option value="H&S">H&S</option>
            </select>
          </div>
          <div className="form-group" style={{ flex: 1, minWidth: 150 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#555', marginBottom: '0.5rem', display: 'block' }}>Section</label>
            <select value={section} onChange={e => setSection(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>
        </div>
      </div>

      {successMsg && (
        <div style={{ background: '#f0fdf4', color: '#166534', padding: '1rem', borderRadius: 8, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid #bbf7d0' }}>
          <CheckCircle size={18} /> {successMsg}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: '#888' }}>
          <Loader2 className="animate-spin" size={24} style={{ margin: '0 auto 1rem' }} /> Loading timetable...
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #f0f0f0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.82rem', fontWeight: 700, color: '#888', borderBottom: '1px solid #f0f0f0', background: '#fafafa', minWidth: 100 }}>Day</th>
                  {times.map((t, i) => (
                    <th key={i} style={{ padding: '8px', borderBottom: '1px solid #f0f0f0', background: '#fafafa', minWidth: 120 }}>
                      <input
                        type="text"
                        value={t}
                        onChange={(e) => handleTimeChange(i, e.target.value)}
                        placeholder="Time"
                        style={{
                          width: '100%',
                          padding: '6px',
                          border: '1px solid transparent',
                          borderRadius: '6px',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: '#888',
                          textAlign: 'center',
                          outline: 'none',
                          background: 'transparent',
                          transition: 'all 0.2s'
                        }}
                        onFocus={(e) => { e.target.style.borderColor = '#ec4899'; e.target.style.background = '#fff'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'transparent'; e.target.style.background = 'transparent'; }}
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map(day => (
                  <tr key={day}>
                    <td style={{ padding: '12px 16px', fontWeight: 700, fontSize: '0.9rem', color: '#111', borderBottom: '1px solid #f5f5f5' }}>{day}</td>
                    {schedule[day].map((subj, i) => (
                      <td key={i} style={{ padding: '8px', borderBottom: '1px solid #f5f5f5' }}>
                        <input
                          type="text"
                          value={subj}
                          onChange={(e) => handleCellChange(day, i, e.target.value)}
                          placeholder="—"
                          style={{
                            width: '100%',
                            padding: '8px',
                            border: '1px solid #eee',
                            borderRadius: '6px',
                            fontSize: '0.85rem',
                            textAlign: 'center',
                            outline: 'none',
                            transition: 'border-color 0.2s'
                          }}
                          onFocus={(e) => e.target.style.borderColor = '#ec4899'}
                          onBlur={(e) => e.target.style.borderColor = '#eee'}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '1.5rem', borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              onClick={handleSave}
              disabled={saving}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#ec4899', color: '#fff', padding: '10px 20px', borderRadius: '8px', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 600, opacity: saving ? 0.7 : 1 }}
            >
              {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              Save Timetable
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
