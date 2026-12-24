import { FileText, Clock, CheckCircle, Link as LinkIcon, Download } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, query, where, onSnapshot, doc, setDoc } from 'firebase/firestore';
import { matchesStudentAudience } from '../../utils/studentAudience';
import { DEMO_ASSIGNMENTS } from '../../utils/demoStudentData';

export default function Assignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState({});
  const notifiedAssignments = useRef(new Set());

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'uploads'), where('category', '==', 'assignments'));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data = data.filter(item => matchesStudentAudience(item, user));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setAssignments(data.length ? data : DEMO_ASSIGNMENTS);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching assignments:', error);
      setAssignments(DEMO_ASSIGNMENTS);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'assignment_progress'), where('studentId', '==', user.uid));
    const unsub = onSnapshot(q, (snapshot) => {
      const states = {};
      snapshot.docs.forEach((item) => {
        states[item.data().assignmentId] = item.data();
      });
      setProgress(states);
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission === 'granted') return;
    if (Notification.permission === 'default') Notification.requestPermission();
  }, []);

  useEffect(() => {
    const checkReminders = () => {
      if (!assignments.length) return;
      assignments.forEach((assignment) => {
        if (!assignment.deadline || progress[assignment.id]?.completed) return;
        const deadline = new Date(assignment.deadline);
        const remaining = deadline.getTime() - Date.now();
        const snoozeUntil = progress[assignment.id]?.snoozeUntil
          ? new Date(progress[assignment.id].snoozeUntil).getTime()
          : 0;
        if (snoozeUntil > Date.now()) return;
        if (remaining > 0 && remaining <= 24 * 60 * 60 * 1000) {
          if (notifiedAssignments.current.has(assignment.id)) return;
          notifiedAssignments.current.add(assignment.id);
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Assignment deadline approaching', {
              body: `${assignment.title} is due ${deadline.toLocaleString()}`,
            });
          }
          try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
              const context = new AudioContextClass();
              const oscillator = context.createOscillator();
              const gain = context.createGain();
              oscillator.frequency.value = 660;
              gain.gain.value = 0.04;
              oscillator.connect(gain);
              gain.connect(context.destination);
              oscillator.start();
              oscillator.stop(context.currentTime + 0.18);
            }
          } catch {
            // Browser audio restrictions can block alarms until user interaction.
          }
        }
      });
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 60 * 1000);
    return () => window.clearInterval(timer);
  }, [assignments, progress]);

  const updateProgress = async (assignmentId, updates) => {
    if (!user?.uid) return;
    await setDoc(doc(db, 'assignment_progress', `${user.uid}_${assignmentId}`), {
      studentId: user.uid,
      assignmentId,
      ...progress[assignmentId],
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  };

  const getPlan = (task) => {
    if (!task.deadline) return ['Review the instructions', 'Complete the first draft', 'Submit before the deadline'];
    const deadline = new Date(task.deadline);
    const now = new Date();
    const days = Math.max(1, Math.ceil((deadline - now) / 86400000));
    const day1 = new Date(now);
    const day2 = new Date(now);
    const day3 = new Date(now);
    day1.setDate(day1.getDate() + Math.min(1, days));
    day2.setDate(day2.getDate() + Math.max(2, Math.ceil(days * 0.6)));
    day3.setDate(day3.getDate() + Math.max(3, days - 1));
    const format = (date) => date.toLocaleDateString();
    return [
      `Understand requirements by ${format(day1)}`,
      `Complete the draft by ${format(day2)}`,
      `Review and submit by ${format(day3)}`,
    ];
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1000 }}>
      <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
        <FileText size={22} style={{ verticalAlign: 'middle', marginRight: 8 }} />Assignments
      </h1>
      <p style={{ color: '#888', marginBottom: '1.5rem' }}>Track and submit your course assignments</p>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading assignments...</div>
      ) : assignments.length > 0 ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {assignments.map((task, i) => (
            <div key={task.id} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', animation: `fadeIn 0.4s ease ${i * 0.05}s forwards`, opacity: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                <div style={{ width: 48, height: 48, borderRadius: 10, background: '#FFF7FA', color: '#F72568', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <FileText size={20} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: 4 }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{task.title}</h3>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: '#888', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', maxWidth: '400px' }}>{task.description}</p>
                  {task.subject && (
                    <p style={{ fontSize: '0.78rem', color: '#F72568', marginTop: 4, fontWeight: 700 }}>{task.subject}</p>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: '0.78rem', color: '#bbb' }}>
                    <Clock size={14} /> Posted on {new Date(task.createdAt?.toMillis() || Date.now()).toLocaleDateString()} by {task.uploaderName}
                  </div>
                  {task.deadline && (
                    <p style={{ marginTop: 6, fontSize: '0.8rem', color: new Date(task.deadline) < new Date() ? '#ef4444' : '#b45309', fontWeight: 700 }}>
                      Deadline: {new Date(task.deadline).toLocaleString()}
                    </p>
                  )}
                  {progress[task.id]?.completed ? (
                    <p style={{ marginTop: 6, color: '#16a34a', fontWeight: 700, fontSize: '0.8rem' }}>Completed</p>
                  ) : (
                    <div style={{ marginTop: 8, maxWidth: 420 }}>
                      <strong style={{ fontSize: '0.78rem', color: '#555' }}>AI completion plan:</strong>
                      {getPlan(task).map((step) => (
                        <div key={step} style={{ fontSize: '0.75rem', color: '#777', marginTop: 3 }}>• {step}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
                {!progress[task.id]?.completed && (
                  <button
                    type="button"
                    onClick={() => updateProgress(task.id, { completed: true })}
                    className="btn-outline"
                    style={{ padding: '7px 12px', fontSize: '0.78rem' }}
                  >
                    <CheckCircle size={15} /> Mark completed
                  </button>
                )}
                {task.deadline && !progress[task.id]?.completed && (
                  <button
                    type="button"
                    onClick={() => {
                      notifiedAssignments.current.delete(task.id);
                      updateProgress(task.id, {
                        snoozeUntil: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                      });
                    }}
                    style={{ border: 'none', background: 'transparent', color: '#F72568', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700 }}
                  >
                    Snooze 1 day
                  </button>
                )}
                <a href={task.contentUrl} target="_blank" rel="noreferrer" className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {task.contentType === 'url' ? <><LinkIcon size={16} /> View Assignment</> : <><Download size={16} /> Download</>}
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0' }}>
          <CheckCircle size={48} color="#22c55e" style={{ margin: '0 auto 1rem', opacity: 0.8 }} />
          <h3 style={{ fontSize: '1.2rem', color: '#333', marginBottom: '0.5rem' }}>All caught up!</h3>
          <p style={{ color: '#888' }}>You have no pending assignments at the moment.</p>
        </div>
      )}
    </div>
  );
}
