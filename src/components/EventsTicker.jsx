import { useEffect, useState } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { Calendar, Megaphone, X } from 'lucide-react';
import { db } from '../firebase';
import { formatTime, getEventStatus, isAudienceRelevant } from '../utils/events';
import './EventsTicker.css';

export default function EventsTicker({ user }) {
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, 'events')), (snapshot) => {
      const next = snapshot.docs
        .map((item) => ({ id: item.id, ...item.data() }))
        .filter((event) => !user || isAudienceRelevant(event, user))
        .filter((event) => ['Upcoming', 'Ongoing'].includes(getEventStatus(event)))
        .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
      setEvents(next);
    }, () => setEvents([]));
    const timer = window.setInterval(() => setEvents((current) => [...current]), 60000);
    return () => { unsubscribe(); window.clearInterval(timer); };
  }, [user]);

  if (!events.length) return null;
  const tickerItems = [...events, ...events];
  const formatDate = (date) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return 'Date unavailable';
    return new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(`${date}T12:00:00+05:30`));
  };

  return (
    <>
      <div className="events-ticker-bar" aria-label="Upcoming and ongoing events">
        <div className="ticker-label"><Megaphone size={14} /><span>EVENTS</span></div>
        <div className="ticker-track-wrapper">
          <div className="ticker-track" style={{ '--item-count': Math.max(events.length, 1) }}>
            {tickerItems.map((event, index) => (
              <button
                type="button"
                key={`${event.id}-${index}`}
                className="ticker-item"
                onClick={() => setSelected(event)}
              >
                <span className="ticker-badge--upcoming">[{event.category}]</span>
                <strong className="ticker-title">{event.title}</strong>
                <span className="ticker-meta"><Calendar size={11} />{formatDate(event.date)}{event.startTime ? ` - ${formatTime(event.startTime)}` : ''}</span>
                <span className="ticker-sep">◆</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {selected && (
        <div className="event-popup-backdrop" onClick={() => setSelected(null)}>
          <div className="event-popup" onClick={(event) => event.stopPropagation()}>
            <button className="event-popup-close" onClick={() => setSelected(null)}><X size={18} /></button>
            {selected.posterUrl && <img src={selected.posterUrl} alt={selected.title} />}
            <span className="event-popup-category">{selected.category}</span>
            <h2>{selected.title}</h2>
            <p>{selected.description}</p>
            <p><strong>{formatDate(selected.date)}</strong>{selected.startTime ? ` · ${formatTime(selected.startTime)}${selected.endTime ? ` – ${formatTime(selected.endTime)}` : ''}` : ''}</p>
            <p>{selected.venue}</p>
          </div>
        </div>
      )}
    </>
  );
}
