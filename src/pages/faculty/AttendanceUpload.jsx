import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import {
  collection, query, onSnapshot, addDoc, doc,
  serverTimestamp, where, writeBatch, getDocs
} from 'firebase/firestore';
import {
  Calendar, UploadCloud, CheckCircle, AlertCircle, FileText,
  Trash2, Link as LinkIcon, Users, BarChart2, Eye, EyeOff,
  TrendingUp, TrendingDown, Minus, Search, ChevronDown, ChevronUp
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import * as XLSX from 'xlsx';

const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'wlnwdtyg';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'gitamw_upload';

async function uploadToCloudinary(file, onProgress) {
  const rawExtensions = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'csv'];
  const ext = file.name.split('.').pop().toLowerCase();
  const resourceType = rawExtensions.includes(ext) ? 'raw' : 'image';
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'gitamw_attendance');
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener('load', () => {
      if (xhr.status === 200) resolve(JSON.parse(xhr.responseText).secure_url);
      else reject(new Error('Upload failed'));
    });
    xhr.addEventListener('error', () => reject(new Error('Network error')));
    xhr.open('POST', uploadUrl);
    xhr.send(formData);
  });
}

// Parse Excel/CSV and return array of { rollNo, name, percentage }
function parseAttendanceExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }); // Get 2D array

        let rollColIdx = -1;
        let pctColIdx = -1;
        let nameColIdx = -1;
        let presentColIdx = -1;
        let absentColIdx = -1;
        let totalColIdx = -1;

        // 1. Scan rows to determine column mappings robustly
        for (let r = 0; r < Math.min(rows.length, 30); r++) {
          const row = rows[r];
          for (let c = 0; c < row.length; c++) {
            const cell = String(row[c]).trim();
            if (!cell) continue;

            // Roll No detection (Data takes precedence over headers to prevent title row bugs)
            if (/^[0-9]{2}[A-Z0-9]{6,10}$/i.test(cell)) {
              rollColIdx = c;
              if (pctColIdx === c) pctColIdx = -1; // Revoke if pct falsely claimed it
              if (nameColIdx === c) nameColIdx = -1;
            } else if (rollColIdx === -1 && /roll|rno|reg|pin|id/i.test(cell)) {
              rollColIdx = c;
            }

            // Percentage detection
            if (pctColIdx === -1 && c !== rollColIdx && /percent|attendance|%|pct/i.test(cell)) {
              pctColIdx = c;
            }
            if (/present|attended|days present/i.test(cell) && c !== rollColIdx) presentColIdx = c;
            if (/absent|days absent/i.test(cell) && c !== rollColIdx) absentColIdx = c;
            if (/total|working days|classes held/i.test(cell) && c !== rollColIdx) totalColIdx = c;

            // Name detection
            if (nameColIdx === -1 && c !== rollColIdx && c !== pctColIdx && /name|student/i.test(cell)) {
              nameColIdx = c;
            }
          }
        }

        // Fallback for pctColIdx if missing headers
        if (pctColIdx === -1 && rollColIdx !== -1) {
           const dataRow = rows.find(row => row[rollColIdx] && /^[0-9]{2}[A-Z0-9]{6,10}$/i.test(String(row[rollColIdx]).trim()));
           if (dataRow) {
             for (let c = 0; c < dataRow.length; c++) {
               if (c === rollColIdx || c === nameColIdx) continue;
               const v = parseFloat(String(dataRow[c]).replace('%', ''));
               if (!isNaN(v) && v >= 0 && v <= 100) {
                 pctColIdx = c;
                 if (v > 30) break; // Likely percentage, not S.No
               }
             }
           }
        }

        // 2. Extract records
        const records = [];
        if (rollColIdx !== -1 && (pctColIdx !== -1 || (presentColIdx !== -1 && totalColIdx !== -1))) {
          rows.forEach(row => {
            const rollStr = String(row[rollColIdx] || '').trim();
            if (/^[0-9]{2}[A-Z0-9]{6,10}$/i.test(rollStr)) {
               const pctVal = parseFloat(String(row[pctColIdx] || '').replace('%', ''));
               const nameStr = nameColIdx !== -1 ? String(row[nameColIdx] || '').trim() : '';
               const present = presentColIdx >= 0 ? parseInt(row[presentColIdx], 10) : null;
               const absent = absentColIdx >= 0 ? parseInt(row[absentColIdx], 10) : null;
               const total = totalColIdx >= 0 ? parseInt(row[totalColIdx], 10) : null;
               const calculatedPresent = present !== null && !isNaN(present) ? present : null;
               const calculatedAbsent = absent !== null && !isNaN(absent) ? absent : null;
               const calculatedTotal = total !== null && !isNaN(total)
                 ? total
                 : calculatedPresent !== null && calculatedAbsent !== null
                   ? calculatedPresent + calculatedAbsent
                   : null;
               const calculatedPct = calculatedPresent !== null && calculatedTotal > 0
                 ? Math.round((calculatedPresent / calculatedTotal) * 10000) / 100
                 : pctVal;
               if (!isNaN(calculatedPct)) {
                 records.push({
                   rollNo: rollStr.toUpperCase(),
                   name: nameStr,
                   percentage: calculatedPct,
                   presentDays: calculatedPresent,
                   absentDays: calculatedAbsent,
                   totalWorkingDays: calculatedTotal,
                 });
               }
            }
          });
        }

        resolve(records);
      } catch (err) {
        reject(new Error('Failed to parse file: ' + err.message));
      }
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsArrayBuffer(file);
  });
}

export default function AttendanceUpload() {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [monthName, setMonthName] = useState('');
  const [targetYear, setTargetYear] = useState('All');
  const [targetBranch, setTargetBranch] = useState('All');
  const [targetSemester, setTargetSemester] = useState('All');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [previewRecords, setPreviewRecords] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [history, setHistory] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [activeTab, setActiveTab] = useState('upload'); // 'upload' | 'analytics'
  const [allStudentAttendance, setAllStudentAttendance] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [expandedMonth, setExpandedMonth] = useState(null);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'attendance_files'), where('uploaderId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setHistory(data);
    });
    return () => unsub();
  }, [user?.uid]);

  // Fetch student attendance records uploaded by this faculty
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, 'attendance_records'), where('uploaderId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setAllStudentAttendance(data);
    });
    return () => unsub();
  }, [user?.uid]);

  const handleFileChange = async (e) => {
    const f = e.target.files[0];
    setFile(f);
    setPreviewRecords([]);
    setShowPreview(false);
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (['xlsx', 'xls', 'csv'].includes(ext)) {
      try {
        const records = await parseAttendanceExcel(f);
        setPreviewRecords(records);
        if (records.length > 0) setShowPreview(true);
      } catch (err) {
        console.warn('Preview parse skipped:', err.message);
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!monthName || (previewRecords.length === 0 && !file)) {
      setError('Please provide a month/title and upload a valid Excel/CSV file.');
      return;
    }
    setLoading(true); setError(''); setMessage(''); setUploadProgress(0);
    try {
      let fileUrl = '';
      let parsedRecords = previewRecords;

      // 1. Upload file to Cloudinary if a file was selected
      if (file) {
        fileUrl = await uploadToCloudinary(file, setUploadProgress);
        const ext = file.name.split('.').pop().toLowerCase();
        if (['xlsx', 'xls', 'csv'].includes(ext)) {
          parsedRecords = await parseAttendanceExcel(file);
        }
      }

      // 3. Save attendance file doc
      const attFileRef = await addDoc(collection(db, 'attendance_files'), {
        monthName,
        fileUrl,
        targetYear,
        targetBranch,
        targetSemester,
        uploaderId: user.uid,
        uploaderName: user.name,
        uploaderDept: user.department || '',
        recordCount: parsedRecords.length,
        createdAt: serverTimestamp()
      });

      // 4. Batch-write individual student attendance records
      if (parsedRecords.length > 0) {
        const BATCH_SIZE = 400;
        for (let i = 0; i < parsedRecords.length; i += BATCH_SIZE) {
          const batch = writeBatch(db);
          parsedRecords.slice(i, i + BATCH_SIZE).forEach(rec => {
            const docRef = doc(collection(db, 'attendance_records'));
            batch.set(docRef, {
              rollNo: rec.rollNo.toUpperCase(),
              studentName: rec.name,
              percentage: rec.percentage,
              presentDays: rec.presentDays ?? null,
              absentDays: rec.absentDays ?? null,
              totalWorkingDays: rec.totalWorkingDays ?? null,
              monthName,
              attendanceFileId: attFileRef.id,
              targetYear,
              targetBranch,
              targetSemester,
              uploaderId: user.uid,
              uploaderName: user.name,
              uploaderDept: user.department || '',
              createdAt: serverTimestamp()
            });
          });
          await batch.commit();
        }
      }

      // 5. Notification
      await addDoc(collection(db, 'notifications'), {
        title: `New Attendance Published`,
        message: `${monthName} Attendance Sheet is now available. Check your attendance!`,
        targetYear,
        targetBranch,
        targetSemester,
        createdAt: serverTimestamp(),
        readBy: [],
        link: `/student/attendance`
      });

      setMessage(`✅ Attendance published! ${parsedRecords.length > 0 ? `${parsedRecords.length} student records auto-updated.` : 'No Excel data parsed — students can view the file.'}`);
      setFile(null); setMonthName(''); setPreviewRecords([]); setShowPreview(false);
      setTimeout(() => setMessage(''), 6000);
    } catch (err) {
      console.error(err);
      setError('Upload failed: ' + err.message);
    }
    setLoading(false);
  };

  const handleDelete = async (item) => {
    if (!window.confirm('Delete this attendance sheet? Student records for this month will also be removed.')) return;
    setDeletingId(item.id);
    try {
      const q = query(collection(db, 'attendance_records'), where('attendanceFileId', '==', item.id));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      snap.docs.forEach(d => batch.delete(d.ref));
      batch.delete(doc(db, 'attendance_files', item.id));
      await batch.commit();
    } catch (err) {
      console.error('Failed to delete attendance sheet:', err);
      alert('Failed to delete');
    }
    setDeletingId(null);
  };

  // Analytics derived data
  const months = [...new Set(allStudentAttendance.map(r => r.monthName))].sort();
  const filteredRecords = allStudentAttendance.filter(r =>
    !searchQ || r.rollNo.toLowerCase().includes(searchQ.toLowerCase()) ||
    (r.studentName || '').toLowerCase().includes(searchQ.toLowerCase())
  );

  // Group by rollNo for overall analytics
  const studentMap = {};
  allStudentAttendance.forEach(r => {
    if (!studentMap[r.rollNo]) studentMap[r.rollNo] = { rollNo: r.rollNo, name: r.studentName, records: [] };
    studentMap[r.rollNo].records.push(r);
  });
  const students = Object.values(studentMap).map(s => ({
    ...s,
    avg: Math.round(s.records.reduce((a, r) => a + r.percentage, 0) / s.records.length)
  })).sort((a, b) => a.avg - b.avg);

  const below75 = students.filter(s => s.avg < 75).length;
  const between75_85 = students.filter(s => s.avg >= 75 && s.avg < 85).length;
  const above85 = students.filter(s => s.avg >= 85).length;

  const getStatusIcon = (pct) => {
    if (pct >= 85) return <TrendingUp size={14} color="#22c55e" />;
    if (pct >= 75) return <Minus size={14} color="#f59e0b" />;
    return <TrendingDown size={14} color="#ef4444" />;
  };
  const getStatusColor = (pct) => pct >= 85 ? '#22c55e' : pct >= 75 ? '#f59e0b' : '#ef4444';
  const getStatusBg = (pct) => pct >= 85 ? '#f0fdf4' : pct >= 75 ? '#fefce8' : '#fef2f2';

  return (
    <div className="animate-fade-in" style={{ maxWidth: 960 }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem', color: '#111' }}>
          <Calendar size={22} style={{ verticalAlign: 'middle', marginRight: 8, color: '#F72568' }} />
          Attendance Management
        </h1>
        <p style={{ color: '#888' }}>Upload Excel sheets — students automatically see their attendance.</p>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: '#f5f5f5', borderRadius: 10, padding: '0.25rem', width: 'fit-content' }}>
        {[
          { key: 'upload', label: 'Upload Sheet', icon: <UploadCloud size={15} /> },
          { key: 'analytics', label: 'Student Analytics', icon: <BarChart2 size={15} /> }
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '0.5rem 1.25rem', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 600, fontSize: '0.9rem',
            background: activeTab === tab.key ? '#fff' : 'transparent',
            color: activeTab === tab.key ? '#F72568' : '#666',
            boxShadow: activeTab === tab.key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s'
          }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'upload' && (
        <>
          {/* Upload Form */}
          <div style={{ background: '#fff', borderRadius: 12, padding: '2rem', border: '1px solid #eee', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', marginBottom: '2rem' }}>
            {message && <div style={{ background: '#f0fdf4', color: '#166534', padding: '1rem', borderRadius: 8, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}><CheckCircle size={18} /> {message}</div>}
            {error && <div style={{ background: '#fef2f2', color: '#991b1b', padding: '1rem', borderRadius: 8, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}><AlertCircle size={18} /> {error}</div>}

            <div style={{ background: '#fffbf0', border: '1px dashed #f59e0b', borderRadius: 10, padding: '1rem', marginBottom: '1.5rem', fontSize: '0.85rem', color: '#92400e' }}>
              <strong>📋 Excel Format Required:</strong> Your Excel sheet must have columns named like <code>RollNo</code>, <code>Name</code>, and <code>Attendance%</code> (or similar). Students will automatically see their attendance when their Roll No matches!
            </div>

            <form onSubmit={handleUpload}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: '#333' }}>Month / Title *</label>
                <input type="text" value={monthName} onChange={e => setMonthName(e.target.value)} placeholder="e.g. September 2026 Attendance" required style={{ width: '100%', padding: '0.75rem', borderRadius: 8, border: '1px solid #ddd', fontSize: '1rem', boxSizing: 'border-box' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Year</label>
                  <select value={targetYear} onChange={e => setTargetYear(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: 8, border: '1px solid #ddd' }}>
                    <option value="All">All Years</option>
                    <option value="1">1st Year</option><option value="2">2nd Year</option>
                    <option value="3">3rd Year</option><option value="4">4th Year</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Branch</label>
                  <select value={targetBranch} onChange={e => setTargetBranch(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: 8, border: '1px solid #ddd' }}>
                    <option value="All">All Branches</option>
                    <option value="CSE">CSE</option><option value="ECE">ECE</option>
                    <option value="EEE">EEE</option><option value="AI&ML">AI&ML</option><option value="H&S">H&S</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Semester</label>
                  <select value={targetSemester} onChange={e => setTargetSemester(e.target.value)} style={{ width: '100%', padding: '0.75rem', borderRadius: 8, border: '1px solid #ddd' }}>
                    <option value="All">All Sems</option>
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={String(s)}>Sem {s}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: '#333' }}>Upload Excel/CSV/PDF Sheet *</label>
                <input type="file" onChange={handleFileChange} accept=".xlsx,.xls,.csv,.pdf" required style={{ display: 'block', width: '100%', padding: '0.75rem', background: '#fafafa', border: '1px solid #ddd', borderRadius: 8, boxSizing: 'border-box' }} />
              </div>

              {previewRecords.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <button type="button" onClick={() => setShowPreview(!showPreview)} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: '#F72568', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                    {showPreview ? <EyeOff size={15} /> : <Eye size={15} />}
                    {showPreview ? 'Hide' : 'Preview / Edit'} parsed data ({previewRecords.length} students found)
                  </button>
                  {showPreview && (
                    <div style={{ marginTop: '0.5rem', maxHeight: 300, overflowY: 'auto', border: '1px solid #eee', borderRadius: 8 }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                        <thead>
                          <tr style={{ background: '#f9f9f9' }}>
                            <th style={{ padding: '8px 12px', textAlign: 'left', color: '#666' }}>Roll No</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left', color: '#666' }}>Name</th>
                            <th style={{ padding: '8px 12px', textAlign: 'right', color: '#666' }}>Attendance%</th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewRecords.map((r, i) => (
                            <tr key={i} style={{ borderTop: '1px solid #f0f0f0' }}>
                              <td style={{ padding: '8px 12px', fontWeight: 600 }}>{r.rollNo}</td>
                              <td style={{ padding: '8px 12px', color: '#555' }}>{r.name || '—'}</td>
                              <td style={{ padding: '8px 12px', textAlign: 'right', color: getStatusColor(r.percentage), fontWeight: 700 }}>
                                <input 
                                  type="number" 
                                  value={r.percentage}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    if(val >= 0 && val <= 100) {
                                      const newRecs = [...previewRecords];
                                      newRecs[i].percentage = val;
                                      setPreviewRecords(newRecs);
                                    }
                                  }}
                                  style={{ width: 60, padding: '4px', textAlign: 'right', border: '1px solid #ddd', borderRadius: 4, fontWeight: 'bold', color: getStatusColor(r.percentage) }}
                                />%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <button type="submit" disabled={loading} style={{ width: '100%', padding: '1rem', background: 'linear-gradient(135deg, #F72568, #c4175b)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, opacity: loading ? 0.8 : 1 }}>
                <UploadCloud size={18} />
                {loading ? (uploadProgress > 0 ? `Uploading... ${uploadProgress}%` : 'Publishing...') : 'Publish Attendance Sheet'}
              </button>
            </form>
          </div>

          {/* Past Uploads */}
          <div style={{ background: '#fff', borderRadius: 12, padding: '2rem', border: '1px solid #eee', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Past Uploads</h2>
            {history.length === 0 ? <p style={{ color: '#888' }}>No attendance files uploaded yet.</p> : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {history.map(item => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', border: '1px solid #eee', borderRadius: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <FileText size={24} color="#F72568" />
                      <div>
                        <h4 style={{ margin: 0 }}>{item.monthName}</h4>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: '#666' }}>
                          {item.targetYear} Yr | {item.targetBranch} | Sem {item.targetSemester}
                          {item.recordCount > 0 && <span style={{ marginLeft: 8, color: '#22c55e', fontWeight: 600 }}>• {item.recordCount} students auto-updated</span>}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <a href={item.fileUrl} target="_blank" rel="noreferrer" style={{ padding: '0.5rem', background: '#f0f9ff', color: '#0284c7', borderRadius: 6, display: 'flex', alignItems: 'center' }}><LinkIcon size={16} /></a>
                      <button onClick={() => handleDelete(item)} disabled={deletingId === item.id} style={{ padding: '0.5rem', background: '#fef2f2', color: '#ef4444', borderRadius: 6, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'analytics' && (
        <div>
          {/* Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            {[
              { label: 'Total Students', val: students.length, color: '#3b82f6', bg: '#eff6ff', icon: <Users size={20} /> },
              { label: 'Below 75%', val: below75, color: '#ef4444', bg: '#fef2f2', icon: <TrendingDown size={20} /> },
              { label: '75% – 85%', val: between75_85, color: '#f59e0b', bg: '#fefce8', icon: <Minus size={20} /> },
              { label: 'Above 85%', val: above85, color: '#22c55e', bg: '#f0fdf4', icon: <TrendingUp size={20} /> },
            ].map(card => (
              <div key={card.label} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: card.bg, color: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{card.icon}</div>
                <div>
                  <p style={{ fontSize: '0.78rem', color: '#888', fontWeight: 600, margin: 0 }}>{card.label}</p>
                  <h3 style={{ fontSize: '1.6rem', fontWeight: 800, margin: 0, color: card.color }}>{card.val}</h3>
                </div>
              </div>
            ))}
          </div>

          {/* Search */}
          <div style={{ background: '#fff', borderRadius: 12, padding: '1.5rem', border: '1px solid #eee', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1rem' }}>
              <Search size={18} color="#aaa" />
              <input
                type="text"
                placeholder="Search by Roll No or Name..."
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: '0.95rem', color: '#333' }}
              />
            </div>

            {/* Month-wise breakdown */}
            {months.length === 0 ? (
              <p style={{ color: '#aaa', textAlign: 'center', padding: '2rem' }}>No attendance data yet. Upload an Excel sheet first.</p>
            ) : months.map(month => {
              const monthRecords = filteredRecords.filter(r => r.monthName === month);
              const isExpanded = expandedMonth === month;
              const avgPct = monthRecords.length > 0 ? Math.round(monthRecords.reduce((a, r) => a + r.percentage, 0) / monthRecords.length) : 0;

              return (
                <div key={month} style={{ marginBottom: '1rem', border: '1px solid #eee', borderRadius: 10, overflow: 'hidden' }}>
                  <div
                    onClick={() => setExpandedMonth(isExpanded ? null : month)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', background: '#fafafa', cursor: 'pointer', userSelect: 'none' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Calendar size={16} color="#F72568" />
                      <span style={{ fontWeight: 700, color: '#222' }}>{month}</span>
                      <span style={{ fontSize: '0.8rem', color: '#888' }}>{monthRecords.length} students</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontWeight: 700, color: getStatusColor(avgPct), fontSize: '0.9rem' }}>Avg: {avgPct}%</span>
                      {isExpanded ? <ChevronUp size={16} color="#aaa" /> : <ChevronDown size={16} color="#aaa" />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ maxHeight: 350, overflowY: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid #f0f0f0' }}>
                            {['Roll No', 'Name', 'Attendance %', 'Status'].map(h => (
                              <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#888', fontWeight: 700, fontSize: '0.78rem' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {monthRecords.sort((a, b) => a.percentage - b.percentage).map((r, i) => (
                            <tr key={r.id} style={{ borderBottom: '1px solid #f5f5f5', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                              <td style={{ padding: '9px 14px', fontWeight: 700, color: '#111' }}>{r.rollNo}</td>
                              <td style={{ padding: '9px 14px', color: '#555' }}>{r.studentName || '—'}</td>
                              <td style={{ padding: '9px 14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{ flex: 1, height: 6, background: '#f0f0f0', borderRadius: 3, overflow: 'hidden', maxWidth: 80 }}>
                                    <div style={{ width: `${r.percentage}%`, height: '100%', background: getStatusColor(r.percentage), borderRadius: 3, transition: 'width 0.6s ease' }} />
                                  </div>
                                  <span style={{ fontWeight: 700, color: getStatusColor(r.percentage) }}>{r.percentage}%</span>
                                </div>
                              </td>
                              <td style={{ padding: '9px 14px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600, background: getStatusBg(r.percentage), color: getStatusColor(r.percentage) }}>
                                  {getStatusIcon(r.percentage)}
                                  {r.percentage >= 85 ? 'Good' : r.percentage >= 75 ? 'Average' : 'Low ⚠️'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
