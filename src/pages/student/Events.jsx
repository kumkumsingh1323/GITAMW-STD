import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { Calendar, MapPin, PartyPopper, X } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { formatTime, friendlyDateLabel, getEventStatus, isAudienceRelevant } from '../../utils/events';

export default function Events() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [tab, setTab] = useState('Upcoming');
  const [selected, setSelected] = useState(null);
  const [tomorrowBanner, setTomorrowBanner] = useState('');
  const [newCount, setNewCount] = useState(0);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsubscribe = onSnapshot(query(collection(db, 'events')), (snapshot) => {
      const relevant = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .filter((event) => isAudienceRelevant(event, user));
      setEvents(relevant);

      const lastVisit = localStorage.getItem(`events_last_visit_${user.uid}`);
      const lastVisitTime = lastVisit ? new Date(lastVisit).getTime() : 0;
      setNewCount(relevant.filter((event) => {
        const created = event.createdAt?.toMillis?.() || 0;
        return created > lastVisitTime;
      }).length);

      const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date()).replace(/\//g, '-');
      const shownKey = localStorage.getItem(`event_tomorrow_banner_${user.uid}_${todayKey}`);
      const tomorrow = new Date(`${todayKey}T12:00:00+05:30`);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowDate = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
      if (!shownKey) {
        const next = relevant.find((event) => event.date === tomorrowDate);
        if (next) setTomorrowBanner(next.title);
        localStorage.setItem(`event_tomorrow_banner_${user.uid}_${todayKey}`, 'shown');
      }
      localStorage.setItem(`events_last_visit_${user.uid}`, new Date().toISOString());
    });
    const timer = window.setInterval(() => setEvents((current) => [...current]), 60000);
    return () => { unsubscribe(); window.clearInterval(timer); };
  }, [user]);

  const upcoming = useMemo(() => events
    .filter((event) => getEventStatus(event) !== 'Completed')
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)), [events]);
  const past = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    return events
      .filter((event) => getEventStatus(event) === 'Completed')
      .filter((event) => new Date(`${event.date}T12:00:00+05:30`) >= cutoff)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [events]);

  const visible = tab === 'Upcoming' ? upcoming : past;

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1100 }}>
      {tomorrowBanner && (
        <div style={{ background: '#FCE7EF', border: '1px solid #F9A8C4', borderRadius: 12, padding: '.8rem 1rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#9D174D' }}>
          <strong>Event tomorrow: {tomorrowBanner}</strong>
          <button onClick={() => setTomorrowBanner('')} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#9D174D' }}><X size={16} /></button>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}><PartyPopper size={22} style={{ marginRight: 8, color: '#E91E63', verticalAlign: 'middle' }} />Events & Announcements</h1>
          <p style={{ color: '#888' }}>Your upcoming campus activities</p>
        </div>
        {newCount > 0 && <span style={{ background: '#E91E63', color: '#fff', borderRadius: 999, padding: '5px 10px', fontSize: '.75rem', fontWeight: 800 }}>{newCount} new</span>}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
        {['Upcoming', 'Past 30 days'].map((name) => (
          <button key={name} onClick={() => setTab(name)} style={{ border: tab === name ? '1px solid #E91E63' : '1px solid #eee', background: tab === name ? '#FCE7EF' : '#fff', color: tab === name ? '#E91E63' : '#555', borderRadius: 999, padding: '7px 14px', cursor: 'pointer', fontWeight: 700 }}>{name}</button>
        ))}
      </div>

      {visible.length ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: '1rem' }}>
          {visible.slice(tab === 'Upcoming' ? 0 : undefined, tab === 'Upcoming' ? 5 : undefined).map((event) => {
            const status = getEventStatus(event);
            const today = friendlyDateLabel(event.date) === 'Today';
            return (
              <button key={event.id} onClick={() => setSelected(event)} style={{ border: today ? '2px solid #E91E63' : '1px solid #eee', background: '#fff', borderRadius: 14, overflow: 'hidden', textAlign: 'left', cursor: 'pointer', padding: 0, color: '#1F2937' }}>
                {event.posterUrl && <img src={event.posterUrl} alt="" style={{ width: '100%', height: 150, objectFit: 'cover' }} />}
                <div style={{ display: 'flex', gap: 10, padding: '1rem' }}>
                  <div style={{ width: 58, height: 58, flexShrink: 0, borderRadius: 10, background: today ? '#E91E63' : '#FCE7EF', color: today ? '#fff' : '#E91E63', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <strong style={{ fontSize: '1.1rem' }}>{event.date?.slice(-2)}</strong>
                    <span style={{ fontSize: '.68rem', fontWeight: 800 }}>{new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(`${event.date}T12:00:00+05:30`))}</span>
                  </div>
                  <div>
                    <span style={{ color: '#E91E63', fontSize: '.72rem', fontWeight: 800 }}>{event.category}</span>
                    <h3 style={{ margin: '3px 0' }}>{event.title}</h3>
                    <p style={{ color: '#666', fontSize: '.78rem', margin: 0 }}><MapPin size={12} /> {event.venue}</p>
                    {event.startTime && <p style={{ color: '#666', fontSize: '.78rem', margin: '4px 0' }}><Calendar size={12} /> {friendlyDateLabel(event.date)} · {formatTime(event.startTime)}{event.endTime ? ` – ${formatTime(event.endTime)}` : ''}</p>}
                    {status === 'Ongoing' && <strong style={{ color: '#E91E63', fontSize: '.72rem' }}>Ongoing</strong>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : <div style={{ background: '#fff', border: '1px solid #eee', borderRadius: 14, padding: '3rem', textAlign: 'center', color: '#888' }}>No {tab.toLowerCase()} events.</div>}

      {selected && (
        <div className="event-popup-backdrop" onClick={() => setSelected(null)}>
          <div className="event-popup" onClick={(event) => event.stopPropagation()}>
            <button className="event-popup-close" onClick={() => setSelected(null)}><X size={18} /></button>
            {selected.posterUrl && <img src={selected.posterUrl} alt={selected.title} />}
            <span className="event-popup-category">{selected.category}</span>
            <h2>{selected.title}</h2>
            <p>{selected.description}</p>
            <p><strong>{friendlyDateLabel(selected.date)}</strong> · {selected.date}{selected.startTime ? ` · ${formatTime(selected.startTime)}${selected.endTime ? ` – ${formatTime(selected.endTime)}` : ''}` : ''}</p>
            <p><MapPin size={14} /> {selected.venue}</p>
          </div>
        </div>
      )}
    </div>
  );
}
