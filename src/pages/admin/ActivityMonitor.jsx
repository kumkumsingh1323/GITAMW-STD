import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { FileText, Briefcase, PartyPopper, Rocket, FolderOpen, Search, Filter } from 'lucide-react';

const CAT_COLORS = {
  events: { bg: '#f3e8ff', color: '#8b5cf6', label: 'Event' },
  assignments: { bg: '#fffbeb', color: '#f59e0b', label: 'Assignment' },
  materials: { bg: '#fff0f0', color: '#ef4444', label: 'Material' },
  internships: { bg: '#d1fae5', color: '#10b981', label: 'Internship' },
  hackathons: { bg: '#fdf2f8', color: '#f43f5e', label: 'Hackathon' },
};

function getCatIcon(cat) {
  switch (cat) {
    case 'assignments': return <FileText size={18} />;
    case 'materials': return <FileText size={18} />;
    case 'internships': return <Briefcase size={18} />;
    case 'events': return <PartyPopper size={18} />;
    case 'hackathons': return <Rocket size={18} />;
    default: return <FileText size={18} />;
  }
}

export default function ActivityMonitor() {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');

  useEffect(() => {
    const q = query(collection(db, 'uploads'));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setUploads(data);
      setLoading(false);
    }, (err) => { console.error(err); setLoading(false); });
    return () => unsub();
  }, []);

  const filtered = uploads.filter(u => {
    const matchCat = filterCat === 'All' || u.category === filterCat;
    const matchSearch = !search ||
      u.title?.toLowerCase().includes(search.toLowerCase()) ||
      u.uploaderName?.toLowerCase().includes(search.toLowerCase()) ||
      u.uploaderEmail?.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1100 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
          Activity Monitor
        </h1>
        <p style={{ color: '#888' }}>See everything uploaded by faculty and admins — who uploaded what and when</p>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {['All', 'events', 'assignments', 'materials', 'internships', 'hackathons'].map(cat => {
          const count = cat === 'All' ? uploads.length : uploads.filter(u => u.category === cat).length;
          const meta = CAT_COLORS[cat] || { bg: '#f0f0f0', color: '#666' };
          return (
            <button key={cat} onClick={() => setFilterCat(cat)}
              style={{ background: filterCat === cat ? meta.color : '#fff', color: filterCat === cat ? '#fff' : meta.color, border: `2px solid ${meta.color}`, borderRadius: 10, padding: '0.75rem 1rem', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', transition: 'all 0.2s', textAlign: 'left' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{count}</div>
              <div style={{ fontSize: '0.75rem', textTransform: 'capitalize' }}>{cat === 'All' ? 'Total Posts' : cat}</div>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid #eee', borderRadius: 10, padding: '10px 14px', marginBottom: '1.5rem' }}>
        <Search size={18} color="#aaa" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by title, faculty name or email..." style={{ border: 'none', outline: 'none', flex: 1, fontSize: '0.9rem', background: 'transparent' }} />
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#aaa' }}>Loading activity…</div>
      ) : filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0', color: '#aaa' }}>
          No uploads found matching your search.
        </div>
      ) : (
        <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, overflow: 'hidden' }}>
          {/* Header row */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 80px', padding: '0.75rem 1.25rem', background: '#fafafa', borderBottom: '1px solid #f0f0f0', fontSize: '0.75rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            <span>Title</span>
            <span>Uploaded By</span>
            <span>Category</span>
            <span>Date</span>
            <span>Action</span>
          </div>
          {filtered.map((item, i) => {
            const meta = CAT_COLORS[item.category] || { bg: '#f0f0f0', color: '#666', label: item.category };
            return (
              <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr 80px', padding: '1rem 1.25rem', borderBottom: '1px solid #fafafa', alignItems: 'center', animation: `fadeIn 0.3s ease ${i * 0.03}s forwards`, opacity: 0, transition: 'background 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                {/* Title */}
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#111', marginBottom: 2 }}>{item.title}</div>
                  {item.description && <div style={{ fontSize: '0.78rem', color: '#aaa', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 280 }}>{item.description}</div>}
                </div>
                {/* Uploader */}
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#333' }}>{item.uploaderName || '—'}</div>
                  <div style={{ fontSize: '0.75rem', color: '#aaa' }}>{item.uploaderEmail || item.uploaderRole || 'faculty'}</div>
                </div>
                {/* Category badge */}
                <div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: meta.bg, color: meta.color, fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: 20 }}>
                    {getCatIcon(item.category)} {meta.label || item.category}
                  </span>
                </div>
                {/* Date */}
                <div style={{ fontSize: '0.8rem', color: '#888' }}>
                  {new Date(item.createdAt?.toMillis() || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
                {/* Action */}
                <div>
                  <a href={item.contentUrl} target="_blank" rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#eff6ff', color: '#3b82f6', padding: '6px 12px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 600, textDecoration: 'none' }}>
                    <FolderOpen size={14} /> Open
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
