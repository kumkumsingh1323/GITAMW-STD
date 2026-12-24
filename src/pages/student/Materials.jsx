import { Search, Filter, FileText, File, Video, Download, Eye, Link as LinkIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { matchesStudentAudience } from '../../utils/studentAudience';
import { DEMO_MATERIALS } from '../../utils/demoStudentData';

const getIcon = (type) => {
  if (type === 'file') return <FileText size={24} color="#ef4444" />;
  if (type === 'url') return <LinkIcon size={24} color="#3b82f6" />;
  return <File size={24} color="#888" />;
};

export default function Materials() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'uploads'), where('category', '==', 'materials'));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Filter based on target (Year, Branch, Semester) or "All"
      data = data.filter(item => matchesStudentAudience(item, user));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setMaterials(data.length ? data : DEMO_MATERIALS);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching study materials:', error);
      setMaterials(DEMO_MATERIALS);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  const filtered = materials.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (m.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>Study Materials</h1>
          <p style={{ color: '#888' }}>Access notes, presentations, and resources provided by faculty</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="#aaa" style={{ position: 'absolute', left: 12, top: 12 }} />
            <input 
              type="text" 
              placeholder="Search materials..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ padding: '10px 14px 10px 36px', borderRadius: 10, border: '1px solid #eee', outline: 'none', background: '#fff' }}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading materials...</div>
      ) : filtered.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
          {filtered.map((mat, i) => (
            <div key={mat.id} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.25rem', transition: 'all 0.3s', animation: `fadeIn 0.4s ease ${i * 0.05}s forwards`, opacity: 0 }} className="hover-lift">
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ width: 48, height: 48, borderRadius: 10, background: '#fafafa', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {getIcon(mat.contentType)}
                </div>
                <div>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 2 }}>{mat.title}</h4>
                  <p style={{ fontSize: '0.8rem', color: '#888', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{mat.description}</p>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f5f5f5' }}>
                <div style={{ fontSize: '0.75rem', color: '#aaa' }}>
                  Uploaded by <span style={{ color: '#666', fontWeight: 600 }}>{mat.uploaderName}</span><br/>
                  {new Date(mat.createdAt?.toMillis() || Date.now()).toLocaleDateString()}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <a href={mat.contentUrl} target="_blank" rel="noreferrer" style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #FFE5EF', background: '#FFE5EF', color: '#F72568', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} title="View Content">
                    {mat.contentType === 'url' ? <LinkIcon size={16} /> : <Download size={16} />}
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0' }}>
          <FileText size={48} color="#ddd" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.2rem', color: '#333', marginBottom: '0.5rem' }}>No Study Materials Found</h3>
          <p style={{ color: '#888' }}>There are no resources available matching your search criteria.</p>
        </div>
      )}
    </div>
  );
}
