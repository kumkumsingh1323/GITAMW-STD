import { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Plus, X, Folder, Code, ExternalLink, Trash2 } from 'lucide-react';
import './Projects.css';

export default function Projects() {
  const [projects, setProjects] = useState(() => {
    try {
      const savedProjects = JSON.parse(localStorage.getItem('student_projects') || '[]');
      return Array.isArray(savedProjects) ? savedProjects : [];
    } catch {
      return [];
    }
  });
  const [showUpload, setShowUpload] = useState(false);
  const [newProj, setNewProj] = useState({ title: '', desc: '', tech: '', url: '' });

  // Draft auto-save
  useEffect(() => {
    if (showUpload) {
      const savedDraft = localStorage.getItem('draft_project');
      if (savedDraft) {
        try {
          setNewProj(JSON.parse(savedDraft));
        } catch (e) {
          console.warn('Invalid draft project:', e);
        }
      }
    } else {
      setNewProj({ title: '', desc: '', tech: '', url: '' });
    }
  }, [showUpload]);

  useEffect(() => {
    if (showUpload) {
      localStorage.setItem('draft_project', JSON.stringify(newProj));
    }
  }, [newProj, showUpload]);

  const saveProjects = (nextProjects) => {
    setProjects(nextProjects);
    localStorage.setItem('student_projects', JSON.stringify(nextProjects));
    window.dispatchEvent(new Event('student-projects-updated'));
  };

  const handleUpload = () => {
    if (!newProj.title || !newProj.desc || !newProj.tech || !newProj.url) {
      alert('Please fill all required fields');
      return;
    }
    saveProjects([{ id: Date.now(), ...newProj }, ...projects]);
    localStorage.removeItem('draft_project');
    setNewProj({ title: '', desc: '', tech: '', url: '' });
    setShowUpload(false);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      saveProjects(projects.filter(p => p.id !== id));
    }
  };

  return (
    <div className="proj-page animate-fade-in">
      <div className="proj-header">
        <div>
          <h1>My Projects</h1>
          <p>Showcase your development work and assignments</p>
        </div>
        <div className="proj-header-right">
          <div className="proj-total"><Folder size={18} color="#F72568" /> Total: <strong>{projects.length}</strong></div>
          <button className="btn-primary" onClick={() => setShowUpload(true)}><Plus size={16} /> Add Project</button>
        </div>
      </div>

      {/* Add Project Modal — rendered via portal so it sits above everything */}
      {showUpload && ReactDOM.createPortal(
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setShowUpload(false)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 16, padding: '2rem',
              width: '100%', maxWidth: 500,
              maxHeight: '90vh', overflowY: 'auto',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
              animation: 'scaleIn 0.2s ease',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Add New Project</h3>
              <button onClick={() => setShowUpload(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', padding: 4 }}>
                <X size={22} />
              </button>
            </div>

            {/* Form */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.83rem', fontWeight: 600, color: '#333', marginBottom: 6 }}>Project Name *</label>
                <input
                  type="text"
                  placeholder="e.g. E-Commerce Website"
                  value={newProj.title}
                  onChange={e => setNewProj({...newProj, title: e.target.value})}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #ddd', borderRadius: 8, fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = '#F72568'}
                  onBlur={e => e.target.style.borderColor = '#ddd'}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.83rem', fontWeight: 600, color: '#333', marginBottom: 6 }}>Description *</label>
                <textarea
                  placeholder="Briefly describe what this project does..."
                  value={newProj.desc}
                  onChange={e => setNewProj({...newProj, desc: e.target.value})}
                  rows={3}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #ddd', borderRadius: 8, fontSize: '0.95rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit' }}
                  onFocus={e => e.target.style.borderColor = '#F72568'}
                  onBlur={e => e.target.style.borderColor = '#ddd'}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.83rem', fontWeight: 600, color: '#333', marginBottom: 6 }}>Technologies Used *</label>
                <input
                  type="text"
                  placeholder="e.g. React, Node.js, MongoDB"
                  value={newProj.tech}
                  onChange={e => setNewProj({...newProj, tech: e.target.value})}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #ddd', borderRadius: 8, fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = '#F72568'}
                  onBlur={e => e.target.style.borderColor = '#ddd'}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.83rem', fontWeight: 600, color: '#333', marginBottom: 6 }}>Project URL (GitHub or Live Link) *</label>
                <input
                  type="url"
                  placeholder="https://github.com/..."
                  value={newProj.url}
                  onChange={e => setNewProj({...newProj, url: e.target.value})}
                  style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #ddd', borderRadius: 8, fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' }}
                  onFocus={e => e.target.style.borderColor = '#F72568'}
                  onBlur={e => e.target.style.borderColor = '#ddd'}
                />
              </div>

              <button
                className="btn-primary w-full"
                style={{ marginTop: '0.5rem', justifyContent: 'center', padding: '12px' }}
                onClick={handleUpload}
              >
                Add Project
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Projects Grid */}
      {projects.length > 0 ? (
        <div className="proj-grid">
          {projects.map((proj, i) => (
            <div key={proj.id} className="proj-card" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="proj-card-top">
                <div className="proj-icon"><Code size={24} /></div>
                <button className="proj-action-btn" title="Delete" onClick={() => handleDelete(proj.id)}><Trash2 size={16} /></button>
              </div>
              <h4 className="proj-title">{proj.title}</h4>
              <p className="proj-desc">{proj.desc}</p>
              <div className="proj-tech-stack">
                {proj.tech.split(',').map((t, idx) => (
                  <span key={idx} className="proj-tech-chip">{t.trim()}</span>
                ))}
              </div>
              <div className="proj-footer">
                <a href={proj.url} target="_blank" rel="noreferrer" className="proj-link">
                  <ExternalLink size={16} /> View Project
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0', marginTop: '2rem' }}>
          <Folder size={48} color="#ddd" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.2rem', color: '#333', marginBottom: '0.5rem' }}>No Projects Yet</h3>
          <p style={{ color: '#888', marginBottom: '1.5rem' }}>Start building your portfolio by adding your first project.</p>
          <button className="btn-outline" onClick={() => setShowUpload(true)}>Add Project</button>
        </div>
      )}
    </div>
  );
}
