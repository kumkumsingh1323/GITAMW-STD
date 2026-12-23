import { useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { collection, addDoc, doc, onSnapshot, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { AlertCircle, BarChart2, CheckCircle, UploadCloud, FileSpreadsheet, Users, CalendarDays, GraduationCap } from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../auth/AuthContext';
import './MarksUpload.css';

function parseMarksFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(new Uint8Array(event.target.result), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
        const records = rows.map((row) => {
          const entries = Object.entries(row);
          const findValue = (patterns) => {
            const entry = entries.find(([key]) => patterns.test(String(key)));
            return entry ? entry[1] : '';
          };
          const rollNo = String(findValue(/roll|rno|reg|pin|id/i)).trim().toUpperCase();
          const name = String(findValue(/name|student/i)).trim();
          const marks = Number(String(findValue(/marks?|score|obtained/i)).replace(/[^0-9.-]/g, ''));
          const totalMarks = Number(String(findValue(/total|max|out of/i)).replace(/[^0-9.-]/g, ''));
          if (!rollNo || !Number.isFinite(marks) || !Number.isFinite(totalMarks) || totalMarks <= 0) return null;
          return {
            rollNo,
            name,
            marks,
            totalMarks,
            percentage: Math.round((marks / totalMarks) * 10000) / 100,
          };
        }).filter(Boolean);
        resolve(records);
      } catch (error) {
        reject(new Error(`Could not parse the marks file: ${error.message}`));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the marks file.'));
    reader.readAsArrayBuffer(file);
  });
}

export default function MarksUpload() {
  const { user } = useAuth();
  const [examName, setExamName] = useState('');
  const [subject, setSubject] = useState('');
  const [targetYear, setTargetYear] = useState('All');
  const [targetBranch, setTargetBranch] = useState('All');
  const [targetSemester, setTargetSemester] = useState('All');
  const [records, setRecords] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.uid) return;
    const marksQuery = query(collection(db, 'marks_files'), where('uploaderId', '==', user.uid));
    return onSnapshot(marksQuery, (snapshot) => {
      const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
      items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setHistory(items);
    });
  }, [user?.uid]);

  const handleFile = async (event) => {
    const selected = event.target.files?.[0];
    setRecords([]);
    setError('');
    if (!selected) return;
    const extension = selected.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(extension)) {
      setError('Please select an Excel or CSV file. PDF text extraction is not available on this screen.');
      return;
    }
    try {
      setRecords(await parseMarksFile(selected));
    } catch (parseError) {
      setError(parseError.message);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!examName.trim() || !subject.trim() || !records.length) {
      setError('Enter exam name and subject, and upload valid marks data.');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const fileRef = await addDoc(collection(db, 'marks_files'), {
        examName: examName.trim(),
        subject: subject.trim(),
        targetYear,
        targetBranch,
        targetSemester,
        uploaderId: user.uid,
        uploaderName: user.name,
        recordCount: records.length,
        createdAt: serverTimestamp(),
      });

      const batch = writeBatch(db);
      records.forEach((record) => {
        const recordRef = doc(collection(db, 'marks_records'));
        batch.set(recordRef, {
          ...record,
          examName: examName.trim(),
          subject: subject.trim(),
          marksFileId: fileRef.id,
          targetYear,
          targetBranch,
          targetSemester,
          uploaderId: user.uid,
          uploaderName: user.name,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await addDoc(collection(db, 'notifications'), {
        title: 'New Exam Marks Published',
        message: `${examName.trim()} — ${subject.trim()}`,
        targetYear,
        targetBranch,
        targetSemester,
        createdAt: serverTimestamp(),
        readBy: [],
        link: '/student/performance',
      });
      setMessage(`Marks published for ${records.length} student records.`);
      setExamName('');
      setSubject('');
      setRecords([]);
    } catch (submitError) {
      setError(`Could not publish marks: ${submitError.message}`);
    }
    setLoading(false);
  };

  const average = records.length
    ? Math.round(records.reduce((sum, record) => sum + record.percentage, 0) / records.length)
    : 0;

  return (
    <div className="marks-page animate-fade-in">
      <header className="marks-page-header">
        <div className="marks-heading-icon"><BarChart2 size={24} /></div>
        <div>
          <h1>Marks Management</h1>
          <p>Upload an Excel or CSV sheet and publish verified marks.</p>
        </div>
      </header>

      {message && <div className="marks-alert marks-success"><CheckCircle size={18} /> {message}</div>}
      {error && <div className="marks-alert marks-error"><AlertCircle size={18} /> {error}</div>}

      <form onSubmit={handleSubmit} className="marks-layout">
        <section className="marks-card marks-form-card">
          <div className="marks-card-heading">
            <div>
              <span className="marks-step">01</span>
              <h2>Exam details</h2>
            </div>
            <CalendarDays size={20} />
          </div>

          <div className="marks-fields">
            <label className="marks-field">
              <span>Exam Name *</span>
              <input className="marks-input" value={examName} onChange={(event) => setExamName(event.target.value)} placeholder="e.g. Mid-Term 1" required />
            </label>
            <label className="marks-field">
              <span>Subject *</span>
              <input className="marks-input" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="e.g. Python" required />
            </label>
            <label className="marks-field"><span>Year</span><select className="marks-input" value={targetYear} onChange={(event) => setTargetYear(event.target.value)}><option value="All">All</option><option value="1">1st Year</option><option value="2">2nd Year</option><option value="3">3rd Year</option><option value="4">4th Year</option></select></label>
            <label className="marks-field"><span>Branch</span><select className="marks-input" value={targetBranch} onChange={(event) => setTargetBranch(event.target.value)}><option value="All">All</option><option>CSE</option><option>ECE</option><option>EEE</option><option>AI&ML</option></select></label>
            <label className="marks-field"><span>Semester</span><select className="marks-input" value={targetSemester} onChange={(event) => setTargetSemester(event.target.value)}><option value="All">All Semesters</option>{[1,2,3,4,5,6,7,8].map((semester) => <option key={semester} value={String(semester)}>Semester {semester}</option>)}</select></label>
          </div>

          <div className="marks-card-heading marks-upload-heading">
            <div>
              <span className="marks-step">02</span>
              <h2>Upload marks</h2>
            </div>
            <FileSpreadsheet size={20} />
          </div>
          <label className="marks-dropzone">
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} required />
            <span className="marks-dropzone-icon"><UploadCloud size={24} /></span>
            <strong>Choose Excel or CSV file</strong>
            <small>Required columns: Roll No, Name, Marks, Total Marks</small>
          </label>
        </section>

        <aside className="marks-card marks-summary-card">
          <div className="marks-card-heading">
            <div>
              <span className="marks-step">03</span>
              <h2>Publish summary</h2>
            </div>
            <Users size={20} />
          </div>
          <div className="marks-summary-grid">
            <div><span>Students</span><strong>{records.length}</strong></div>
            <div><span>Class Average</span><strong>{records.length ? `${average}%` : '—'}</strong></div>
          </div>
          <button type="submit" className="marks-publish-btn" disabled={loading || !records.length}>
            <UploadCloud size={18} /> {loading ? 'Publishing...' : 'Publish Marks'}
          </button>
        </aside>

        {records.length > 0 && (
          <section className="marks-card marks-review-card">
            <div className="marks-review-heading">
              <div>
                <GraduationCap size={20} />
                <h2>Review extracted records</h2>
              </div>
              <span>{records.length} students</span>
            </div>
            <div className="marks-table-wrap">
              <table className="marks-table">
                <thead><tr><th>Roll No</th><th>Student Name</th><th>Marks</th><th>Total</th><th>Percentage</th></tr></thead>
                <tbody>{records.map((record, index) => (
                  <tr key={`${record.rollNo}_${index}`}>
                    <td><strong>{record.rollNo}</strong></td>
                    <td>{record.name || '—'}</td>
                    <td><input className="marks-edit" type="number" value={record.marks} min="0" onChange={(event) => setRecords((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, marks: Number(event.target.value), percentage: Math.round((Number(event.target.value) / item.totalMarks) * 10000) / 100 } : item))} /></td>
                    <td>{record.totalMarks}</td>
                    <td><span className={`marks-score ${record.percentage >= 75 ? 'good' : record.percentage >= 40 ? 'average' : 'low'}`}>{record.percentage}%</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        )}
      </form>

      {history.length > 0 && (
        <section className="marks-card marks-history-card">
          <div className="marks-review-heading">
            <div><FileSpreadsheet size={20} /><h2>Published exam sheets</h2></div>
          </div>
          <div className="marks-history-list">
            {history.map((item) => (
              <div className="marks-history-item" key={item.id}>
                <span className="marks-history-icon"><FileSpreadsheet size={18} /></span>
                <div><strong>{item.examName}</strong><small>{item.subject} · {item.recordCount} records</small></div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
