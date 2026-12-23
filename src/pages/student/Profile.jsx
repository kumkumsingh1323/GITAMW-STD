import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { User, Mail, Book, MapPin, Calendar, Edit3, Github, Linkedin, Globe, Code, Shield } from 'lucide-react';
import EditProfileModal from '../../components/EditProfileModal';

export default function Profile() {
  const { user } = useAuth();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  const calcProgress = () => {
    let score = 20; // base score for creating account
    if (user?.bio) score += 20;
    if (user?.skills?.length > 0) score += 20;
    if (user?.socialLinks?.github) score += 10;
    if (user?.socialLinks?.linkedin) score += 10;
    if (user?.socialLinks?.portfolio) score += 20;
    return score > 100 ? 100 : score;
  };

  const progress = calcProgress();

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1000, margin: '0 auto' }}>
    <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #f0f0f0', overflow: 'hidden', marginBottom: '2rem' }}>
        {/* Cover Photo */}
        <div style={{
          height: 160,
          background: user?.coverURL ? 'none' : 'linear-gradient(135deg, #FFE5EF, #f3e8ff)',
          position: 'relative', overflow: 'hidden',
        }}>
          {user?.coverURL && (
            <img src={user.coverURL} alt="cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          )}
        </div>

        <div style={{ padding: '0 2rem 2rem', position: 'relative' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: -40, marginBottom: '1rem' }}>
            {/* Avatar */}
            <div style={{
              width: 100, height: 100, borderRadius: '50%',
              background: user?.photoURL ? 'none' : 'linear-gradient(135deg, #F72568, #c4175b)',
              border: '4px solid #fff', boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.5rem', fontWeight: 800, color: '#fff', overflow: 'hidden',
            }}>
              {user?.photoURL
                ? <img src={user.photoURL} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : (user?.avatar || 'U')
              }
            </div>
            <button className="btn-outline" style={{ padding: '8px 16px' }} onClick={() => setIsEditModalOpen(true)}>
              <Edit3 size={16} /> Edit Profile
            </button>
          </div>
          
          <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#111', marginBottom: 4 }}>{user?.name || 'Student Name'}</h1>
          <p style={{ color: '#666', fontSize: '1rem', marginBottom: '1rem' }}>{user?.rollNo || 'ID: 12345'} • {user?.department || 'Department'}</p>
          
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: '#555', background: '#f5f5f5', padding: '6px 12px', borderRadius: 20 }}>
              <Book size={14} /> Year {user?.year || '1'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: '#555', background: '#f5f5f5', padding: '6px 12px', borderRadius: 20 }}>
              <Calendar size={14} /> Semester {user?.semester || '1'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: '#555', background: '#f5f5f0', padding: '6px 12px', borderRadius: 20 }}>
              <Shield size={14} /> Section {user?.section || 'A'}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: '#555', background: '#f5f5f5', padding: '6px 12px', borderRadius: 20 }}>
              <Mail size={14} /> {user?.email || 'email@gitmw.edu'}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        {/* Left Column */}
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <div style={{ background: '#fff', padding: '1.5rem', borderRadius: 14, border: '1px solid #f0f0f0' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid #f0f0f0', paddingBottom: '0.75rem' }}>About Me</h3>
            {user?.bio ? (
              <p style={{ color: '#555', fontSize: '0.95rem', lineHeight: 1.6 }}>{user.bio}</p>
            ) : (
              <p style={{ color: '#aaa', fontSize: '0.9rem', fontStyle: 'italic', textAlign: 'center', padding: '1rem 0' }}>
                No bio added yet. Click 'Edit Profile' to add one.
              </p>
            )}
          </div>
          
          <div style={{ background: '#fff', padding: '1.5rem', borderRadius: 14, border: '1px solid #f0f0f0' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid #f0f0f0', paddingBottom: '0.75rem' }}>Skills</h3>
            {user?.skills && user.skills.length > 0 ? (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {user.skills.map((skill, i) => (
                  <span key={i} style={{ background: '#f8f9fa', border: '1px solid #e9ecef', padding: '6px 12px', borderRadius: 8, fontSize: '0.85rem', color: '#333', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Code size={14} color="#F72568" /> {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ color: '#aaa', fontSize: '0.9rem', fontStyle: 'italic', textAlign: 'center', padding: '1rem 0' }}>
                No skills added yet.
              </p>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'grid', gap: '1.5rem', alignContent: 'start' }}>
          <div style={{ background: '#fff', padding: '1.5rem', borderRadius: 14, border: '1px solid #f0f0f0' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid #f0f0f0', paddingBottom: '0.75rem' }}>Profile Completion</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.85rem', fontWeight: 600 }}>
              <span>Progress</span>
              <span style={{ color: '#F72568' }}>{progress}%</span>
            </div>
            <div style={{ height: 8, background: '#f0f0f0', borderRadius: 4, overflow: 'hidden', marginBottom: '1rem' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: '#F72568', borderRadius: 4, transition: 'width 0.3s ease' }}></div>
            </div>
            {progress < 100 && (
              <p style={{ fontSize: '0.8rem', color: '#888' }}>Complete your profile by adding bio, skills, and links.</p>
            )}
          </div>

          <div style={{ background: '#fff', padding: '1.5rem', borderRadius: 14, border: '1px solid #f0f0f0' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid #f0f0f0', paddingBottom: '0.75rem' }}>Social Links</h3>
            {user?.socialLinks && (user.socialLinks.github || user.socialLinks.linkedin || user.socialLinks.portfolio) ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {user.socialLinks.github && (
                  <a href={`https://${user.socialLinks.github.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#333', textDecoration: 'none', fontSize: '0.9rem', padding: '8px', borderRadius: 8, background: '#f5f5f5' }}>
                    <Github size={18} /> GitHub
                  </a>
                )}
                {user.socialLinks.linkedin && (
                  <a href={`https://${user.socialLinks.linkedin.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0077b5', textDecoration: 'none', fontSize: '0.9rem', padding: '8px', borderRadius: 8, background: '#f0f7fb' }}>
                    <Linkedin size={18} /> LinkedIn
                  </a>
                )}
                {user.socialLinks.portfolio && (
                  <a href={`https://${user.socialLinks.portfolio.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#F72568', textDecoration: 'none', fontSize: '0.9rem', padding: '8px', borderRadius: 8, background: '#FFF0F5' }}>
                    <Globe size={18} /> Portfolio
                  </a>
                )}
              </div>
            ) : (
              <p style={{ color: '#aaa', fontSize: '0.9rem', fontStyle: 'italic', textAlign: 'center', padding: '1rem 0' }}>
                No links added yet.
              </p>
            )}
          </div>
        </div>
      </div>
      
      <EditProfileModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} user={user} />
    </div>
  );
}
