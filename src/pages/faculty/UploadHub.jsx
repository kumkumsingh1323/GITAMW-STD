import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, query, onSnapshot } from 'firebase/firestore';
import { UploadCloud, Link as LinkIcon, FileText, CheckCircle, PartyPopper, Briefcase, Trash2, Image, X, Megaphone, Rocket, BarChart2, CalendarDays } from 'lucide-react';
import './UploadHub.css';

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'wlnwdtyg';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'gitamw_upload';

// Helper: upload a file to Cloudinary and return secure_url
// Automatically uses 'raw' resource type for PDFs/docs so they open correctly
async function uploadToCloudinary(file, onProgress) {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Cloudinary is not configured.');
  }

  // Determine correct resource_type: images use 'image', PDFs/docs/ppts use 'raw'
  const rawExtensions = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'rar'];
  const ext = file.name.split('.').pop().toLowerCase();
  const resourceType = rawExtensions.includes(ext) ? 'raw' : 'image';

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'gitamw_uploads');


  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    xhr.addEventListener('load', () => {
      if (xhr.status === 200) {
        resolve(JSON.parse(xhr.responseText).secure_url);
      } else {
        const errResponse = JSON.parse(xhr.responseText);
        reject(new Error(errResponse?.error?.message || 'File upload to Cloudinary failed.'));
      }
    });
    xhr.addEventListener('error', () => reject(new Error('Network error during file upload.')));
    xhr.addEventListener('abort', () => reject(new Error('File upload was cancelled.')));
    xhr.open('POST', uploadUrl);
    xhr.send(formData);
  });
}

export default function UploadHub() {
  const { user } = useAuth();
  const location = useLocation();

  const getCategoryFromPath = useCallback(() => {
    if (location.pathname.includes('assignments')) return 'assignments';
    if (location.pathname.includes('materials')) return 'materials';
    if (location.pathname.includes('events')) return 'events';
    if (location.pathname.includes('hackathons')) return 'hackathons';
    if (location.pathname.includes('internships')) return 'internships';
    return 'materials';
  }, [location.pathname]);

  const [category, setCategory] = useState(getCategoryFromPath());
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState('');
  const [deadline, setDeadline] = useState('');
  const [contentType, setContentType] = useState('url');
  const [contentUrl, setContentUrl] = useState('');
  const [file, setFile] = useState(null);
  // Optional banner image (for hackathons & internships)
  const [bannerImage, setBannerImage] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');

  const [targetYear, setTargetYear] = useState('All');
  const [targetBranch, setTargetBranch] = useState('All');
  const [targetSemester, setTargetSemester] = useState('All');

  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imageProgress, setImageProgress] = useState(0);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const [history, setHistory] = useState([]);

  const showImageUpload = category === 'hackathons' || category === 'internships';

  useEffect(() => {
    setCategory(getCategoryFromPath());
  }, [getCategoryFromPath]);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'uploads')); // Fetch all uploads
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setHistory(data);
    }, (err) => console.error(err));
    return () => unsub();
  }, [user?.uid]);

  const handleBannerChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setBannerImage(f);
    setBannerPreview(URL.createObjectURL(f));
  };

  const clearBanner = () => {
    setBannerImage(null);
    setBannerPreview('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    setUploadProgress(0);
    setImageProgress(0);

    try {
      let finalContentUrl = contentUrl;
      let bannerUrl = '';

      // 1. Upload main content file if needed
      if (contentType === 'file') {
        if (!file) {
          setErrorMsg('Please select a file to upload.');
          setLoading(false);
          return;
        }
        finalContentUrl = await uploadToCloudinary(file, setUploadProgress);
      }

      // 2. Upload optional banner image if provided
      if (showImageUpload && bannerImage) {
        bannerUrl = await uploadToCloudinary(bannerImage, setImageProgress);
      }

      await addDoc(collection(db, 'uploads'), {
        title,
        description,
        category,
        contentType,
        contentUrl: finalContentUrl,
        ...(bannerUrl && { bannerUrl }),
        ...(category === 'assignments' && { subject, deadline }),
        targetYear,
        targetBranch,
        targetSemester,
        uploaderId: user.uid,
        uploaderName: user.name,
        createdAt: serverTimestamp()
      });

      // Create notification
      await addDoc(collection(db, 'notifications'), {
        title: `New ${category.charAt(0).toUpperCase() + category.slice(1)} Published`,
        message: category === 'assignments' && deadline
          ? `${title} — deadline: ${new Date(deadline).toLocaleString()}`
          : title,
        targetYear,
        targetBranch,
        targetSemester,
        createdAt: serverTimestamp(),
        readBy: [],
        link: `/student/${category === 'marks' ? 'performance' : category}`
      });

      setSuccessMsg('✅ Published successfully!');
      setTitle('');
      setDescription('');
      setSubject('');
      setDeadline('');
      setContentUrl('');
      setFile(null);
      setBannerImage(null);
      setBannerPreview('');
      setUploadProgress(0);
      setImageProgress(0);

      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to upload. Please try again.');
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this upload? Students will no longer see it.')) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'uploads', id));
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Failed to delete. Please try again.');
    }
    setDeletingId(null);
  };

  const getCategoryIcon = (cat) => {
    switch (cat) {
      case 'announcements': return <Megaphone size={20} color="#f97316" />;
      case 'assignments': return <FileText size={20} color="#f59e0b" />;
      case 'materials': return <FileText size={20} color="#ef4444" />;
      case 'marks': return <BarChart2 size={20} color="#3b82f6" />;
      case 'attendance': return <CalendarDays size={20} color="#22c55e" />;
      case 'internships': return <Briefcase size={20} color="#10b981" />;
      case 'events': return <PartyPopper size={20} color="#8b5cf6" />;
      case 'hackathons': return <Rocket size={20} color="#f43f5e" />;
      case 'others': return <FileText size={20} color="#9ca3af" />;
      default: return <FileText size={20} color="#3b82f6" />;
    }
  };

  return (
    <div className="upload-hub animate-fade-in">
      <div className="hub-header">
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem', color: '#111' }}>Upload Hub</h1>
        <p style={{ color: '#888' }}>Publish resources, assignments, events, hackathons and internships directly to your students.</p>
      </div>

      <div className="hub-content">
        {/* ─── FORM ─── */}
        <div className="upload-form-card hover-lift">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: '#333' }}>Create New Post</h2>
          {successMsg && <div className="hub-alert hub-success"><CheckCircle size={16} /> {successMsg}</div>}
          {errorMsg && <div className="hub-alert hub-error">{errorMsg}</div>}

          <form onSubmit={handleSubmit} className="upload-form">
            {/* Category */}
            <div className="form-group">
              <label>Category *</label>
              <select value={category} onChange={e => setCategory(e.target.value)} required className="hub-input">
                <option value="announcements">Announcements</option>
                <option value="materials">Study Materials</option>
                <option value="assignments">Assignments</option>
                <option value="marks">Marks</option>
                <option value="attendance">Attendance</option>
                <option value="events">Events</option>
                <option value="hackathons">Hackathons</option>
                <option value="internships">Internships</option>
                <option value="others">Others</option>
              </select>
            </div>

            {/* Title */}
            <div className="form-group">
              <label>Title *</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required placeholder="e.g. Chapter 4 Notes, Hackathon Registration" className="hub-input" />
            </div>

            {/* Description */}
            <div className="form-group">
              <label>Description (Optional)</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows="3" placeholder="Add some context or instructions..." className="hub-input"></textarea>
            </div>

            {category === 'assignments' && (
              <div className="form-row">
                <div className="form-group">
                  <label>Subject *</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    required
                    placeholder="e.g. Python Programming"
                    className="hub-input"
                  />
                </div>
                <div className="form-group">
                  <label>Submission Deadline *</label>
                  <input
                    type="datetime-local"
                    value={deadline}
                    onChange={(event) => setDeadline(event.target.value)}
                    required
                    className="hub-input"
                  />
                </div>
              </div>
            )}

            {/* Optional Banner Image for Hackathons & Internships */}
            {showImageUpload && (
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Image size={15} color="#8b5cf6" /> Banner / Poster Image <span style={{ color: '#aaa', fontWeight: 400, fontSize: '0.8rem' }}>(Optional)</span>
                </label>
                {bannerPreview ? (
                  <div style={{ position: 'relative', display: 'inline-block', marginBottom: 6 }}>
                    <img src={bannerPreview} alt="Banner preview" style={{ maxWidth: '100%', maxHeight: 160, borderRadius: 10, objectFit: 'cover', border: '1px solid #eee' }} />
                    <button type="button" onClick={clearBanner} style={{ position: 'absolute', top: 4, right: 4, background: '#fff', border: 'none', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.18)' }}>
                      <X size={14} color="#f43f5e" />
                    </button>
                  </div>
                ) : (
                  <input type="file" accept="image/*" onChange={handleBannerChange} className="hub-input" style={{ background: '#fff', padding: '8px' }} />
                )}
                {loading && imageProgress > 0 && imageProgress < 100 && (
                  <div style={{ marginTop: 4, fontSize: '0.8rem', color: '#8b5cf6' }}>Uploading image… {imageProgress}%</div>
                )}
              </div>
            )}

            {/* Content Type toggle */}
            <div className="form-group">
              <label>Content Type</label>
              <div className="type-toggle">
                <button type="button" className={contentType === 'url' ? 'type-btn active' : 'type-btn'} onClick={() => setContentType('url')}><LinkIcon size={14} /> URL Link</button>
                <button type="button" className={contentType === 'file' ? 'type-btn active' : 'type-btn'} onClick={() => setContentType('file')}>
                  {category === 'events' ? <Image size={14} /> : <UploadCloud size={14} />} {category === 'events' ? 'Image Upload' : 'File Upload'}
                </button>
              </div>
            </div>

            {/* Content input */}
            <div className="form-group">
              <label>{contentType === 'url' ? 'External URL *' : (category === 'events' ? 'Upload Image *' : 'Upload File *')}</label>
              {contentType === 'url' ? (
                <input type="url" value={contentUrl} onChange={e => setContentUrl(e.target.value)} required placeholder="https://..." className="hub-input" />
              ) : (
                <input type="file" accept={category === 'events' ? 'image/*' : '*/*'} onChange={e => setFile(e.target.files[0])} required className="hub-input" style={{ background: '#fff', padding: '8px' }} />
              )}
            </div>

            {/* Target Audience */}
            <div className="target-section">
              <h3 style={{ fontSize: '0.9rem', color: '#555', marginBottom: '0.5rem', marginTop: '1rem' }}>Target Audience</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>Year</label>
                  <select value={targetYear} onChange={e => setTargetYear(e.target.value)} className="hub-input">
                    <option value="All">All Years</option>
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Branch</label>
                  <select value={targetBranch} onChange={e => setTargetBranch(e.target.value)} className="hub-input">
                    <option value="All">All Branches</option>
                    <option value="CSE">CSE</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                    <option value="AI&ML">AI&ML</option>
                    <option value="H&S">H&S</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Semester</label>
                  <select value={targetSemester} onChange={e => setTargetSemester(e.target.value)} className="hub-input">
                    <option value="All">All Semesters</option>
                    <option value="1">Sem 1</option>
                    <option value="2">Sem 2</option>
                    <option value="3">Sem 3</option>
                    <option value="4">Sem 4</option>
                    <option value="5">Sem 5</option>
                    <option value="6">Sem 6</option>
                    <option value="7">Sem 7</option>
                    <option value="8">Sem 8</option>
                  </select>
                </div>
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '1rem', display: 'flex', gap: '8px', justifyContent: 'center', flexDirection: 'column', alignItems: 'center' }} disabled={loading}>
              {loading ? (
                <>
                  <span>{uploadProgress > 0 ? `Uploading… ${uploadProgress}%` : 'Publishing…'}</span>
                  {uploadProgress > 0 && (
                    <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.3)', borderRadius: '2px', marginTop: '4px' }}>
                      <div style={{ width: `${uploadProgress}%`, height: '100%', background: '#fff', borderRadius: '2px', transition: 'width 0.3s' }} />
                    </div>
                  )}
                </>
              ) : <><UploadCloud size={18} /> Publish Content</>}
            </button>
          </form>
        </div>

        {/* ─── HISTORY ─── */}
        <div className="upload-history-card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: '#333' }}>Recent Uploads</h2>
          <div className="history-list">
            {history.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 0', color: '#aaa' }}>
                <FileText size={40} style={{ opacity: 0.5, marginBottom: '1rem' }} />
                <p>No uploads yet.</p>
              </div>
            ) : (
              history.map((item, i) => (
                <div key={item.id} className="history-item animate-fade-in" style={{ animationDelay: `${i * 0.05}s`, flexDirection: 'column', alignItems: 'stretch', gap: 0 }}>
                  {/* Banner image if exists */}
                  {(item.bannerUrl || (item.category === 'events' && item.contentType === 'file' && item.contentUrl)) && (
                    <img src={item.bannerUrl || item.contentUrl} alt="banner" style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: '8px 8px 0 0', marginBottom: 0 }} />
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: (item.bannerUrl || (item.category === 'events' && item.contentType === 'file')) ? '0.75rem 0 0' : 0 }}>
                    <div className="history-icon">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div className="history-details" style={{ flex: 1 }}>
                      <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#222' }}>{item.title}</h4>
                      <span className="history-meta">{item.category.toUpperCase()} • {new Date(item.createdAt?.toMillis() || Date.now()).toLocaleDateString()}</span>
                      <span className="history-target">Target: {item.targetYear === 'All' ? 'All Yrs' : `Yr ${item.targetYear}`} | {item.targetBranch} | {item.targetSemester === 'All' ? 'All Sems' : `Sem ${item.targetSemester}`}</span>
                    </div>
                    {/* Action buttons */}
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <a href={item.contentUrl} target="_blank" rel="noreferrer" className="history-link-btn" title="View content">
                        <LinkIcon size={16} />
                      </a>
                      {item.uploaderId === user.uid && (
                        <button
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          title="Delete upload"
                          style={{
                            background: deletingId === item.id ? '#fecaca' : '#fff0f0',
                            border: '1px solid #fecaca',
                            borderRadius: 8,
                            padding: '6px 10px',
                            cursor: 'pointer',
                            color: '#ef4444',
                            display: 'flex',
                            alignItems: 'center',
                            transition: 'all 0.2s'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
