import { Briefcase, Building, MapPin, Calendar, Clock, CheckCircle, Link as LinkIcon, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { matchesStudentAudience } from '../../utils/studentAudience';

export default function Internships() {
  const { user } = useAuth();
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'uploads'), where('category', '==', 'internships'));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data = data.filter(item => matchesStudentAudience(item, user));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setInternships(data);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            <Briefcase size={22} style={{ verticalAlign: 'middle', marginRight: 8, color: '#10b981' }} />Internships
          </h1>
          <p style={{ color: '#888' }}>Find the latest internship opportunities posted by faculty</p>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>Loading internships...</div>
      ) : internships.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
          {internships.map((intern, i) => (
          <div key={intern.id} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 16, overflow: 'hidden', transition: 'all 0.3s', animation: `fadeIn 0.4s ease ${i * 0.05}s forwards`, opacity: 0 }} className="hover-lift">
              {/* Banner image */}
              {intern.bannerUrl && (
                <img src={intern.bannerUrl} alt="internship banner" style={{ width: '100%', height: 160, objectFit: 'cover' }} />
              )}
              <div style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 10, background: '#d1fae5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Briefcase size={20} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111', marginBottom: '4px' }}>{intern.title}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#666' }}>
                      <Calendar size={14} /> Posted on {new Date(intern.createdAt?.toMillis() || Date.now()).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                
                <p style={{ fontSize: '0.85rem', color: '#555', marginBottom: '1.5rem', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {intern.description}
                </p>
                
                <div style={{ paddingTop: '1rem', borderTop: '1px solid #f5f5f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: '#aaa' }}>
                    Posted by <span style={{ color: '#666', fontWeight: 600 }}>{intern.uploaderName}</span>
                  </div>
                  <a href={intern.contentUrl} target="_blank" rel="noreferrer" className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', textDecoration: 'none', background: '#10b981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {intern.contentType === 'url' ? <><LinkIcon size={16} /> View Details</> : <><Download size={16} /> Download Info</>}
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0' }}>
          <Briefcase size={48} color="#ddd" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.2rem', color: '#333', marginBottom: '0.5rem' }}>No Internships Found</h3>
          <p style={{ color: '#888' }}>There are currently no internship opportunities matching your criteria.</p>
        </div>
      )}
    </div>
  );
}
