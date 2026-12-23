import { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { Upload, Download, Trash2, Award, Trophy, Briefcase, Code, Filter, Plus, X, Eye } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { db } from '../../firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, query, where, onSnapshot, setDoc } from 'firebase/firestore';
import './Certificates.css';

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'wlnwdtyg';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'gitamw_upload';

async function uploadToCloudinary(file) {
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) {
    throw new Error('Cloudinary is not configured.');
  }
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'gitamw_certificates');


  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.addEventListener('load', () => {
      if (xhr.status === 200) resolve(JSON.parse(xhr.responseText).secure_url);
      else reject(new Error('Cloudinary upload failed: ' + (JSON.parse(xhr.responseText)?.error?.message || 'Unknown error')));
    });
    xhr.addEventListener('error', () => reject(new Error('Network error')));
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`);
    xhr.send(formData);
  });
}

const CATEGORIES = ['All', 'Hackathon', 'Internship', 'Workshop', 'Course', 'Technical', 'Cultural', 'Sports', 'Achievement', 'Others'];

const getCategoryColor = (cat) => {
  const colors = {
    Hackathon: '#F72568', Internship: '#8b5cf6', Workshop: '#f59e0b',
    Course: '#3b82f6', Technical: '#06b6d4', Cultural: '#ec4899',
    Sports: '#22c55e', Achievement: '#f97316', Others: '#6b7280',
  };
  return colors[cat] || '#888';
};

export default function Certificates() {
  const { user } = useAuth();
  const [certs, setCerts] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [showUpload, setShowUpload] = useState(false);
  const [newCert, setNewCert] = useState({ title: '', issuer: '', category: 'Technical', date: '', duration: '', prize: '', roadmapTopic: '', link: '' });
  const [file, setFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'certificates'), where('studentId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setCerts(data);
    });
    return () => unsub();
  }, [user?.uid]);

  const filtered = activeCategory === 'All' ? certs : certs.filter(c => c.category === activeCategory);

  const getCategoryFields = (category) => {
    switch (category) {
      case 'Hackathon': return { title: 'Event Name', issuer: 'College/Organizer Name', showDuration: false, showPrize: true };
      case 'Internship': return { title: 'Role / Position', issuer: 'Company Name', showDuration: true, showPrize: false };
      case 'Workshop': return { title: 'Workshop Topic', issuer: 'Organizing Body', showDuration: false, showPrize: false };
      case 'Course': return { title: 'Course Name', issuer: 'Platform / Institution', showDuration: false, showPrize: false };
      case 'Sports':
      case 'Cultural': return { title: 'Event / Competition', issuer: 'Organized By', showDuration: false, showPrize: true };
      case 'Others': return { title: 'Title / Description', issuer: 'Issued By', showDuration: false, showPrize: false };
      case 'Technical':
      case 'Achievement':
      default: return { title: 'Achievement Title', issuer: 'Awarding Organization', showDuration: false, showPrize: true };
    }
  };
  
  const fields = getCategoryFields(newCert.category);

  const handleUpload = async () => {
    if (!newCert.title || !newCert.issuer || !newCert.date || !file || (fields.showDuration && !newCert.duration)) {
      alert('Please fill all required fields and select a file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert('Certificate file must be 10 MB or smaller.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      alert('Only JPG, PNG, and PDF certificate files are allowed.');
      return;
    }
    setLoading(true);
    try {
      const imageUrl = await uploadToCloudinary(file);
      await addDoc(collection(db, 'certificates'), {
        ...newCert,
        imageUrl,
        studentId: user.uid,
        studentName: user.name,
        studentEmail: user.email,
        studentBranch: user.department || 'N/A',
        studentYear: user.year || 'N/A',
        createdAt: serverTimestamp()
      });
      await setDoc(doc(db, 'career_goals', user.uid), { certificateCount: certs.length + 1 }, { merge: true });
      setNewCert({ title: '', issuer: '', category: 'Technical', date: '', duration: '', prize: '', roadmapTopic: '', link: '' });
      setFile(null);
      setShowUpload(false);
    } catch (error) {
      alert(error.message);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this certificate?')) {
      try {
        await deleteDoc(doc(db, 'certificates', id));
        await setDoc(doc(db, 'career_goals', user.uid), { certificateCount: Math.max(0, certs.length - 1) }, { merge: true });
      } catch (err) {
        console.error('Failed to delete certificate:', err);
        alert('Failed to delete');
      }
    }
  };

  return (
    <div className="cert-page animate-fade-in">
      <div className="cert-header">
        <div>
          <h1>Certificate Vault</h1>
          <p>Manage and showcase your achievements</p>
        </div>
        <div className="cert-header-right">
          <div className="cert-total"><Award size={18} color="#F72568" /> Total: <strong>{certs.length}</strong></div>
          <button className="btn-primary" onClick={() => setShowUpload(true)}><Plus size={16} /> Upload Certificate</button>
        </div>
      </div>

      {previewImage && ReactDOM.createPortal(
        <div className="upload-overlay" style={{ zIndex: 2000 }} onClick={() => setPreviewImage(null)}>
          <div style={{ position: 'relative', maxWidth: '800px', width: '90%', maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <button className="close-btn" style={{ position: 'absolute', top: -40, right: 0, color: '#fff' }} onClick={() => setPreviewImage(null)}><X size={28} /></button>
            <img src={previewImage} alt="Preview" style={{ width: '100%', maxHeight: '85vh', objectFit: 'contain', background: '#000', borderRadius: 8 }} />
          </div>
        </div>,
        document.body
      )}

      {showUpload && ReactDOM.createPortal(
        <div className="upload-overlay" onClick={() => setShowUpload(false)}>
          <div className="upload-modal animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="upload-modal-header">
              <h3>Upload Certificate</h3>
              <button className="close-btn" onClick={() => setShowUpload(false)}><X size={20} /></button>
            </div>
            <div className="upload-form">
              <label>Category</label>
              <select value={newCert.category} onChange={e => setNewCert({...newCert, category: e.target.value})}>
                {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <label>{fields.title}</label>
              <input type="text" placeholder={`e.g. AWS Cloud Practitioner`} value={newCert.title} onChange={e => setNewCert({...newCert, title: e.target.value})} />
              <label>{fields.issuer}</label>
              <input type="text" placeholder={`e.g. Amazon Web Services`} value={newCert.issuer} onChange={e => setNewCert({...newCert, issuer: e.target.value})} />
              {fields.showDuration && (
                <>
                  <label>Duration (Months)</label>
                  <input type="number" min="1" placeholder="e.g. 3" value={newCert.duration} onChange={e => setNewCert({...newCert, duration: e.target.value})} />
                </>
              )}
              {fields.showPrize && (
                <>
                  <label>Prize / Position (Optional)</label>
                  <input type="text" placeholder="e.g. 1st Prize, Winner, Top 10" value={newCert.prize || ''} onChange={e => setNewCert({...newCert, prize: e.target.value})} />
                </>
              )}
              <label>Date Earned</label>
              <input type="month" value={newCert.date} onChange={e => setNewCert({...newCert, date: e.target.value})} />
              <label>Roadmap Topic (Optional)</label>
              <input type="text" placeholder="e.g. Python Fundamentals" value={newCert.roadmapTopic} onChange={e => setNewCert({...newCert, roadmapTopic: e.target.value})} />
              <label>Certificate Link (Optional)</label>
              <input type="url" placeholder="https://..." value={newCert.link} onChange={e => setNewCert({...newCert, link: e.target.value})} />
              <label>Certificate File</label>
              <div className="file-drop" onClick={() => fileRef.current?.click()}>
                {file ? (
                  <div style={{ color: '#F72568', fontWeight: 600 }}>File Selected: {file.name} ✓</div>
                ) : (
                  <>
                    <Upload size={24} color="#bbb" />
                    <p>Click to select image or PDF file</p>
                    <span>JPG, PNG, PDF</span>
                  </>
                )}
                <input type="file" ref={fileRef} hidden accept=".jpg,.jpeg,.png,.pdf" onChange={e => setFile(e.target.files[0])} />
              </div>
              <button className="btn-primary w-full" onClick={handleUpload} disabled={loading}>
                {loading ? 'Uploading...' : 'Upload Certificate'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <div className="cert-filters">
        {CATEGORIES.map(cat => (
          <button key={cat} className={`filter-chip ${activeCategory === cat ? 'active' : ''}`} onClick={() => setActiveCategory(cat)}>
            {cat}
          </button>
        ))}
      </div>

      <div className="cert-grid">
        {filtered.map((cert, i) => (
          <div key={cert.id} className="cert-card" style={{ animationDelay: `${i * 0.05}s` }}>
            {cert.imageUrl && (
              <div style={{ height: 120, width: '100%', marginBottom: 12, borderRadius: 8, overflow: 'hidden', background: '#f5f5f5' }}>
                {cert.imageUrl.includes('.pdf') ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#bbb', flexDirection: 'column' }}>
                    <FileText size={32} />
                    <span style={{ fontSize: '0.75rem', marginTop: 8 }}>PDF Document</span>
                  </div>
                ) : (
                  <img src={cert.imageUrl} alt="cert" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}
              </div>
            )}
            <div className="cert-card-top">
              <span className="cert-badge" style={{ background: getCategoryColor(cert.category) + '15', color: getCategoryColor(cert.category) }}>
                {cert.category}
              </span>
              <span className="cert-date">{cert.date}</span>
            </div>
            <h4 className="cert-title">{cert.title}</h4>
            <p className="cert-issuer" style={{ marginBottom: cert.prize ? '0.25rem' : '1rem' }}>{cert.issuer}</p>
            {cert.prize && (
              <p style={{ fontSize: '0.82rem', color: '#F72568', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Trophy size={14} />
                {cert.prize}
              </p>
            )}
            <div className="cert-actions">
              {cert.imageUrl && !cert.imageUrl.includes('.pdf') && (
                <button className="cert-action-btn" title="Preview" onClick={() => setPreviewImage(cert.imageUrl)}><Eye size={15} /></button>
              )}
              <a href={cert.imageUrl} download target="_blank" rel="noreferrer" className="cert-action-btn" title="Download / View PDF" style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Download size={15} /></a>
              <button className="cert-action-btn danger" title="Delete" onClick={() => handleDelete(cert.id)}><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
