import { useState, useEffect, useRef } from 'react';
import { X, Save, AlertCircle, Camera, Image, User } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'wlnwdtyg';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'gitamw_upload';

// Convert file to base64 string for preview only
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadToCloudinary(file) {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Cloudinary is not configured.');
  }
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'gitamw_profiles');

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`);
    xhr.onload = () => {
      if (xhr.status === 200) resolve(JSON.parse(xhr.responseText).secure_url);
      else reject(new Error('Upload failed.'));
    };
    xhr.onerror = () => reject(new Error('Network error.'));
    xhr.send(formData);
  });
}

export default function EditProfileModal({ isOpen, onClose, user }) {
  const { updateUserProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    bio: '',
    skills: '',
    github: '',
    linkedin: '',
    portfolio: '',
    year: '',
    semester: '',
    department: '',
    section: '',
  });

  // Image states
  const [avatarPreview, setAvatarPreview] = useState(null);   // new upload preview
  const [coverPreview, setCoverPreview] = useState(null);     // new upload preview
  const [avatarFile, setAvatarFile] = useState(null);         // file to upload
  const [coverFile, setCoverFile] = useState(null);           // file to upload

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  useEffect(() => {
    if (user && isOpen) {
      const savedDraft = localStorage.getItem(`draft_profile_${user.uid}`);
      if (savedDraft) {
        try {
          const draft = JSON.parse(savedDraft);
          setFormData(draft.formData);
          setError('');
          // Note: we don't restore files from localStorage since they are File objects
          return;
        } catch (e) {
          console.error('Error parsing draft:', e);
        }
      }

      setFormData({
        bio: user.bio || '',
        skills: user.skills ? user.skills.join(', ') : '',
        github: user.socialLinks?.github || '',
        linkedin: user.socialLinks?.linkedin || '',
        portfolio: user.socialLinks?.portfolio || '',
        year: user.year || '',
        semester: user.semester || '',
        department: user.department || '',
        section: user.section || '',
      });
      setAvatarPreview(null);
      setCoverPreview(null);
      setAvatarFile(null);
      setCoverFile(null);
      setError('');
    }
  }, [user, isOpen]);

  useEffect(() => {
    if (user && isOpen) {
      const draft = { formData };
      localStorage.setItem(`draft_profile_${user.uid}`, JSON.stringify(draft));
    }
  }, [formData, user, isOpen]);

  if (!isOpen) return null;

  const handleImageChange = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image size must be under 2MB.');
      return;
    }
    setError('');
    const base64 = await fileToBase64(file);
    if (type === 'avatar') {
      setAvatarPreview(base64);
      setAvatarFile(file);
    } else {
      setCoverPreview(base64);
      setCoverFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const skillsArray = formData.skills
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '');

    const newData = {
      bio: formData.bio,
      skills: skillsArray,
      socialLinks: {
        github: formData.github,
        linkedin: formData.linkedin,
        portfolio: formData.portfolio,
      },
      year: formData.year,
      semester: formData.semester,
      department: formData.department,
      section: formData.section,
    };

    try {
      let avatarUrl = undefined;
      let coverUrl = undefined;

      if (avatarFile) avatarUrl = await uploadToCloudinary(avatarFile);
      if (coverFile) coverUrl = await uploadToCloudinary(coverFile);

      if (avatarUrl) newData.photoURL = avatarUrl;
      if (coverUrl)  newData.coverURL = coverUrl;

      const res = await updateUserProfile(newData);
      setLoading(false);

      if (res.success) {
        localStorage.removeItem(`draft_profile_${user.uid}`);
        onClose();
      } else {
        setError(res.error || 'Failed to update profile.');
      }
    } catch (err) {
      console.error('Failed to upload images:', err);
      setLoading(false);
      setError('Failed to upload images. Please try again.');
    }
  };

  const currentAvatar = avatarPreview || user?.photoURL || null;
  const currentCover  = coverPreview  || user?.coverURL  || null;

  const inputStyle = {
    width: '100%', padding: '0.7rem 0.9rem', borderRadius: 8,
    border: '1px solid #e5e7eb', fontSize: '0.9rem',
    background: '#fafafa', outline: 'none', boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  };
  const labelStyle = { display: 'block', marginBottom: 6, fontSize: '0.85rem', fontWeight: 600, color: '#444' };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 1000, padding: '1rem',
    }}>
      <div style={{
        background: '#fff', borderRadius: 20, width: '100%', maxWidth: 540,
        maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }}>
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem', display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', borderBottom: '1px solid #f0f0f0', flexShrink: 0,
        }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>✏️ Edit Profile</h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#888', padding: 4, borderRadius: 6 }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ overflowY: 'auto', flex: 1, padding: '0 0 1.5rem' }}>
          {/* ─── Cover Photo ─────────────────────────────── */}
          <div style={{ position: 'relative', height: 140, background: currentCover ? 'none' : 'linear-gradient(135deg, #FFE5EF, #f3e8ff)', overflow: 'hidden', cursor: 'pointer' }}
            onClick={() => coverInputRef.current?.click()}>
            {currentCover
              ? <img src={currentCover} alt="cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : null}
            <div style={{
              position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: 6, color: '#fff', transition: 'opacity 0.2s',
              opacity: currentCover ? 0 : 1,
            }}
              className="cover-hover-overlay">
              <Image size={24} />
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Click to upload cover photo</span>
            </div>
            {/* Always show small camera icon on hover */}
            <div
              onClick={(e) => { e.stopPropagation(); coverInputRef.current?.click(); }}
              style={{
              position: 'absolute', bottom: 8, right: 8,
              background: 'rgba(0,0,0,0.55)', borderRadius: '50%', width: 32, height: 32,
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
              cursor: 'pointer'
            }}>
              <Camera size={15} />
            </div>
            <input ref={coverInputRef} type="file" accept="image/*" style={{ display: 'none' }}
              onChange={(e) => handleImageChange(e, 'cover')} />
          </div>

          {/* ─── Avatar ──────────────────────────────────── */}
          <div style={{ padding: '0 1.5rem', position: 'relative', marginTop: -40, marginBottom: '1rem' }}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <div
                onClick={() => avatarInputRef.current?.click()}
                style={{
                  width: 90, height: 90, borderRadius: '50%',
                  background: currentAvatar ? 'none' : 'linear-gradient(135deg, #F72568, #c4175b)',
                  border: '4px solid #fff', boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '2rem', fontWeight: 800, color: '#fff',
                  cursor: 'pointer', overflow: 'hidden', position: 'relative',
                }}>
                {currentAvatar
                  ? <img src={currentAvatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  : (user?.avatar || <User size={36} />)
                }
                {/* Overlay */}
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0,
                  transition: 'opacity 0.2s', borderRadius: '50%',
                }}
                  className="avatar-hover">
                  <Camera size={20} color="#fff" />
                </div>
              </div>
              {/* Camera badge */}
              <div
                onClick={() => avatarInputRef.current?.click()}
                style={{
                  position: 'absolute', bottom: 2, right: 2,
                  background: '#F72568', borderRadius: '50%', width: 28, height: 28,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', border: '2px solid #fff', boxShadow: '0 2px 8px rgba(247,37,104,0.4)',
                }}>
                <Camera size={13} color="#fff" />
              </div>
              <input ref={avatarInputRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={(e) => handleImageChange(e, 'avatar')} />
            </div>
            <p style={{ fontSize: '0.75rem', color: '#aaa', marginTop: 6 }}>Max 2MB • JPG, PNG, WEBP</p>
          </div>

          <div style={{ padding: '0 1.5rem', display: 'grid', gap: '1.1rem' }}>
            {error && (
              <div style={{ background: '#FEE2E2', color: '#DC2626', padding: '0.8rem 1rem', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                <AlertCircle size={16} /> {error}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={labelStyle}>Year</label>
                <select value={formData.year} onChange={(e) => setFormData({ ...formData, year: e.target.value })} style={inputStyle}>
                  <option value="">Select</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Semester</label>
                <select value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: e.target.value })} style={inputStyle}>
                  <option value="">Select</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option><option value="6">6</option><option value="7">7</option><option value="8">8</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Branch</label>
                <select value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} style={inputStyle}>
                  <option value="">Select</option><option value="CSE">CSE</option><option value="ECE">ECE</option><option value="EEE">EEE</option><option value="AI&ML">AI&ML</option><option value="H&S">H&S</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Section</label>
                <select value={formData.section} onChange={(e) => setFormData({ ...formData, section: e.target.value })} style={inputStyle}>
                  <option value="">Select</option><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option>
                </select>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Bio</label>
              <textarea
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder="Tell us about yourself..."
                style={{ ...inputStyle, minHeight: 90, resize: 'vertical' }}
              />
            </div>

            <div>
              <label style={labelStyle}>Skills <span style={{ fontWeight: 400, color: '#999' }}>(comma separated)</span></label>
              <input
                type="text"
                value={formData.skills}
                onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                placeholder="React, Python, Design..."
                style={inputStyle}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={labelStyle}>GitHub</label>
                <input type="text" value={formData.github}
                  onChange={(e) => setFormData({ ...formData, github: e.target.value })}
                  placeholder="github.com/username" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>LinkedIn</label>
                <input type="text" value={formData.linkedin}
                  onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                  placeholder="linkedin.com/in/name" style={inputStyle} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Portfolio / Website</label>
              <input type="text" value={formData.portfolio}
                onChange={(e) => setFormData({ ...formData, portfolio: e.target.value })}
                placeholder="https://yourwebsite.com" style={inputStyle} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button type="button" onClick={onClose}
                style={{ padding: '0.7rem 1.4rem', background: '#f5f5f5', color: '#555', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem' }}>
                Cancel
              </button>
              <button type="submit" disabled={loading}
                style={{ padding: '0.7rem 1.6rem', background: 'linear-gradient(135deg, #F72568, #c4175b)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Saving...' : <><Save size={16} /> Save Changes</>}
              </button>
            </div>
          </div>
        </form>
      </div>

      <style>{`
        .cover-hover-overlay { pointer-events: none; }
        div:hover > .cover-hover-overlay { opacity: 1 !important; }
        div:hover > .avatar-hover { opacity: 1 !important; }
      `}</style>
    </div>
  );
}
