import { Rocket, Trophy, Calendar, Link as LinkIcon, Download } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { matchesStudentAudience } from '../../utils/studentAudience';
import { DEMO_HACKATHONS } from '../../utils/demoStudentData';

export default function Hackathons() {
  const { user } = useAuth();
  const [hackathons, setHackathons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'uploads'), where('category', '==', 'hackathons'));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data = data.filter(item => matchesStudentAudience(item, user));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setHackathons(data.length ? data : DEMO_HACKATHONS);
      setLoading(false);
    }, (err) => {
      console.error('Error fetching hackathons:', err);
      setHackathons(DEMO_HACKATHONS);
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
          <Rocket size={22} style={{ verticalAlign: 'middle', marginRight: 8, color: '#8b5cf6' }} />
          Hackathon Announcements
        </h1>
        <p style={{ color: '#888' }}>Hackathons and competitions posted by your faculty</p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#aaa' }}>Loading hackathons...</div>
      ) : hackathons.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.25rem' }}>
          {hackathons.map((hack, i) => (
          <div
              key={hack.id}
              className="hover-lift"
              style={{
                background: '#fff',
                border: '1px solid #f0f0f0',
                borderRadius: 14,
                overflow: 'hidden',
                transition: 'all 0.3s',
                animation: `fadeIn 0.4s ease ${i * 0.05}s forwards`,
                opacity: 0
              }}
            >
              {/* Banner image */}
              {hack.bannerUrl && (
                <img src={hack.bannerUrl} alt="hackathon banner" style={{ width: '100%', height: 160, objectFit: 'cover' }} />
              )}
              <div style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1rem' }}>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'linear-gradient(135deg,#f43f5e22,#f43f5e11)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Rocket size={22} color="#f43f5e" />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '3px 10px', borderRadius: 6, background: '#fdf2f8', color: '#f43f5e', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Hackathon
                    </span>
                  </div>
                </div>

                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 6, color: '#111' }}>{hack.title}</h3>
                {hack.description && (
                  <p style={{ fontSize: '0.85rem', color: '#666', marginBottom: '1rem', lineHeight: 1.5 }}>
                    {hack.description}
                  </p>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid #f0f0f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#bbb' }}>
                    <Calendar size={13} />
                    {new Date(hack.createdAt?.toMillis() || Date.now()).toLocaleDateString()} • {hack.uploaderName}
                  </div>
                  <a
                    href={hack.contentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary"
                    style={{ padding: '7px 14px', fontSize: '0.82rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    {hack.contentType === 'url' ? <><LinkIcon size={14} /> View</> : <><Download size={14} /> Download</>}
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0' }}>
          <Rocket size={48} color="#ddd" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.2rem', color: '#333', marginBottom: '0.5rem' }}>No Hackathons Posted Yet</h3>
          <p style={{ color: '#888' }}>Your faculty hasn't posted any hackathon announcements yet. Check back soon!</p>
        </div>
      )}
    </div>
  );
}
