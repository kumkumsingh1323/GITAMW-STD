import { useEffect, useState } from 'react';
import { Calendar, Edit3, MapPin, Plus, Trash2, Upload, X } from 'lucide-react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { EVENT_CATEGORIES, formatTime, friendlyDateLabel, getEventStatus } from '../utils/events';
import './EventManagement.css';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'wlnwdtyg';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'gitamw_upload';

async function uploadPoster(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('Poster/PDF must be 5 MB or smaller.');
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) throw new Error('Only JPG, PNG, and PDF attachments are allowed.');
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', UPLOAD_PRESET);
  form.append('folder', 'gitamw_events');
  const resource = file.type === 'application/pdf' ? 'raw' : 'image';
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resource}/upload`, { method: 'POST', body: form });
  if (!response.ok) throw new Error('Attachment upload failed.');
  return (await response.json()).secure_url;
}

const emptyForm = {
  title: '',
  description: '',
  date: '',
  startTime: '',
  endTime: '',
  venue: '',
  category: 'Other',
  audience: { branch: 'All', year: 'All', section: 'All' },
  posterUrl: '',
};

export default function EventManagement() {
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState('Upcoming');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, 'events'), orderBy('date', 'asc')), (snapshot) => {
      setEvents(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setEvents((current) => [...current]), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const openCreate = () => {
    setEditingId('');
    setForm(emptyForm);
    setFile(null);
    setError('');
    setShowForm(true);
  };

  const openEdit = (event) => {
    setEditingId(event.id);
    setForm({
      title: event.title || '',
      description: event.description || '',
      date: event.date || '',
      startTime: event.startTime || '',
      endTime: event.endTime || '',
      venue: event.venue || '',
      category: event.category || 'Other',
      audience: event.audience || { branch: 'All', year: 'All', section: 'All' },
      posterUrl: event.posterUrl || '',
    });
    setFile(null);
    setError('');
    setShowForm(true);
  };

  const saveEvent = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (form.date < new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/\//g, '-')) {
        throw new Error('Event date cannot be in the past.');
      }
      if (form.endTime && form.endTime < form.startTime) throw new Error('End time cannot be before start time.');
      let posterUrl = form.posterUrl;
      if (file) posterUrl = await uploadPoster(file);
      const idToken = await auth.currentUser?.getIdToken();
      const method = editingId ? 'PUT' : 'POST';
      const response = await fetch('/api/events', {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ ...form, posterUrl, id: editingId || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save event.');
      setShowForm(false);
      setEditingId('');
      setForm(emptyForm);
    } catch (saveError) {
      setError(saveError.message);
    }
    setSaving(false);
  };

  const deleteEvent = async (eventId) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      const idToken = await auth.currentUser?.getIdToken();
      const response = await fetch('/api/events', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ id: eventId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not delete event.');
    } catch (deleteError) {
      alert(deleteError.message);
    }
  };

  const filteredEvents = events.filter((event) => filter === 'All' || getEventStatus(event) === filter);

  return (
    <div className="event-management animate-fade-in">
      <div className="event-header">
        <div>
          <div className="event-title-row">
            <span className="event-heading-icon"><Calendar size={19} /></span>
            <h1>Events & Announcements</h1>
          </div>
          <p>Create and manage campus events</p>
        </div>
        <button className="btn-primary event-add-button" onClick={openCreate}><Plus size={17} /> Add Event</button>
      </div>

      <div className="event-filters" role="group" aria-label="Filter events by status">
        {['Upcoming', 'Ongoing', 'Completed', 'All'].map((name) => (
          <button type="button" key={name} className={`event-filter ${filter === name ? 'active' : ''}`} onClick={() => setFilter(name)} aria-pressed={filter === name}>{name}</button>
        ))}
      </div>

      {showForm && (
        <div className="event-form-card">
          <div className="event-form-header">
            <div>
              <span className="event-form-eyebrow">{editingId ? 'UPDATE CAMPUS EVENT' : 'NEW CAMPUS EVENT'}</span>
              <h2>{editingId ? 'Edit event details' : 'Add an event'}</h2>
              <p>Share the details students need to know.</p>
            </div>
            <button type="button" className="event-close-button" onClick={() => setShowForm(false)} aria-label="Close event form"><X size={20} /></button>
          </div>
          {error && <div className="event-error" role="alert">{error}</div>}
          <form onSubmit={saveEvent} className="event-form">
            <label className="event-field event-field-full">
              <span>Event title <b>*</b></span>
              <input className="event-input" required placeholder="e.g. Annual Tech Fest" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="event-field event-field-full">
              <span>Description <b>*</b></span>
              <textarea className="event-input event-description" required rows="3" placeholder="What is the event about?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </label>
            <div className="event-form-grid">
              <label className="event-field">
                <span>Date <b>*</b></span>
                <input className="event-input" required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </label>
              <label className="event-field">
                <span>Start time <b>*</b></span>
                <input className="event-input" required type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </label>
              <label className="event-field">
                <span>End time</span>
                <input className="event-input" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </label>
              <label className="event-field">
                <span>Venue <b>*</b></span>
                <input className="event-input" required placeholder="e.g. Main Auditorium" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
              </label>
            </div>
            <div className="event-section-heading">
              <h3>Audience & category</h3>
              <p>Choose who should see this event.</p>
            </div>
            <div className="event-form-grid event-audience-grid">
              <label className="event-field">
                <span>Category</span>
                <select className="event-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{EVENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select>
              </label>
              <label className="event-field">
                <span>Branch</span>
                <select className="event-input" value={form.audience.branch} onChange={(e) => setForm({ ...form, audience: { ...form.audience, branch: e.target.value } })}><option>All</option><option>CSE</option><option>ECE</option><option>EEE</option><option>AI&ML</option><option>H&S</option></select>
              </label>
              <label className="event-field">
                <span>Year</span>
                <select className="event-input" value={form.audience.year} onChange={(e) => setForm({ ...form, audience: { ...form.audience, year: e.target.value } })}><option>All</option><option>1</option><option>2</option><option>3</option><option>4</option></select>
              </label>
              <label className="event-field">
                <span>Section</span>
                <input className="event-input" placeholder="All sections" value={form.audience.section} onChange={(e) => setForm({ ...form, audience: { ...form.audience, section: e.target.value } })} />
              </label>
            </div>
            <label className={`event-upload ${file ? 'has-file' : ''}`}>
              <span className="event-upload-icon"><Upload size={18} /></span>
              <span className="event-upload-copy">
                <strong>{file ? file.name : 'Add an event poster or document'}</strong>
                <small>{file ? 'Click to choose a different file' : 'JPG, PNG or PDF · maximum 5 MB'}</small>
              </span>
              <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>
            <div className="event-form-actions">
              <button type="button" className="event-cancel-button" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button>
              <button type="submit" className="btn-primary event-submit-button" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Event'}</button>
            </div>
          </form>
        </div>
      )}

      {filteredEvents.length ? (
        <div className="event-grid">
          {filteredEvents.map((event) => {
            const status = getEventStatus(event);
            return (
              <div key={event.id} className="event-card">
                {event.posterUrl && <img src={event.posterUrl} alt="" className="event-poster" />}
                <div className="event-card-content">
                  <div className="event-card-top">
                    <span className={`event-status event-status-${status.toLowerCase()}`}>{status}</span>
                    <div className="event-card-actions">
                      <button type="button" title="Edit" aria-label={`Edit ${event.title}`} onClick={() => openEdit(event)} className="event-action-button"><Edit3 size={15} /></button>
                      <button type="button" title="Delete" aria-label={`Delete ${event.title}`} onClick={() => deleteEvent(event.id)} className="event-action-button danger"><Trash2 size={15} /></button>
                    </div>
                  </div>
                  <h3>{event.title}</h3>
                  <p className="event-card-description">{event.description}</p>
                  <p className="event-card-meta"><Calendar size={14} /> {friendlyDateLabel(event.date)} · {event.date}</p>
                  {event.startTime && <p className="event-card-meta">{formatTime(event.startTime)}{event.endTime ? ` – ${formatTime(event.endTime)}` : ''}</p>}
                  <p className="event-card-meta"><MapPin size={14} /> {event.venue}</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : <div className="event-empty-state"><Calendar size={30} /><strong>No {filter.toLowerCase()} events</strong><span>Add an event to keep students informed.</span></div>}
    </div>
  );
}
