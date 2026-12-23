import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, onSnapshot, query, writeBatch, doc } from 'firebase/firestore';
import { Eye, Download, Printer, User, Mail, GraduationCap, Award, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function AdminCertificates() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');

  useEffect(() => {
    const q = query(collection(db, 'certificates'));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setCerts(data);
      setLoading(false);
    }, (err) => { console.error(err); setLoading(false); });
    return () => unsub();
  }, []);

  const getBranch = (cert) => cert.studentBranch || cert.studentDepartment || 'N/A';
  const getYear = (cert) => String(cert.studentYear || 'N/A');
  const branchOptions = [...new Set(certs.map(getBranch))].sort((a, b) => a.localeCompare(b));
  const yearOptions = [...new Set(certs.map(getYear))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const filteredCerts = certs.filter((cert) => (
    (selectedBranch === 'All' || getBranch(cert) === selectedBranch) &&
    (selectedYear === 'All' || getYear(cert) === selectedYear)
  ));

  const handlePrint = (imageUrl) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Print Certificate</title>
          <style>
            @media print {
              @page { size: landscape; margin: 0; }
              body { margin: 0; display: flex; justify-content: center; align-items: center; height: 100vh; background: #fff; }
              img { max-width: 100%; max-height: 100%; object-fit: contain; }
            }
          </style>
        </head>
        <body>
          <img src="${imageUrl}" onload="window.print(); window.close();" />
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleExport = async () => {
    if (filteredCerts.length === 0) return;

    const wb = XLSX.utils.book_new();
    const groups = new Map();
    filteredCerts.forEach((cert) => {
      const key = `${getBranch(cert)}\u0000${getYear(cert)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(cert);
    });

    const usedSheetNames = new Set();
    groups.forEach((groupCerts, key) => {
      const [branch, year] = key.split('\u0000');
      const sheetBase = groups.size === 1 && selectedBranch !== 'All' && selectedYear !== 'All'
        ? 'Certificates'
        : `${branch}-${year}`;
      let sheetName = sheetBase.replace(/[\\/?*[\]:]/g, '-').slice(0, 31) || 'Certificates';
      let suffix = 2;
      while (usedSheetNames.has(sheetName)) {
        const ending = `-${suffix++}`;
        sheetName = `${sheetBase.slice(0, 31 - ending.length)}${ending}`;
      }
      usedSheetNames.add(sheetName);

      const excelData = groupCerts.map((cert) => ({
        "Student Name": cert.studentName || 'N/A',
        "Email": cert.studentEmail || 'N/A',
        "Year": getYear(cert),
        "Branch": getBranch(cert),
        "Certificate Category": cert.category || 'N/A',
        "Title / Role": cert.title || 'N/A',
        "Issuer / Org": cert.issuer || 'N/A',
        "Date": cert.date || 'N/A',
        "Prize / Position": cert.prize || 'N/A',
        "Upload Time": new Date(cert.createdAt?.toMillis() || Date.now()).toLocaleString('en-IN'),
        "Certificate Link": cert.imageUrl ? "Downloaded Certificate" : 'No Link',
        "Status": cert.status === 'Downloaded' ? 'Old' : 'New'
      }));
      const ws = XLSX.utils.json_to_sheet(excelData);
      groupCerts.forEach((cert, idx) => {
        if (cert.imageUrl) {
          const cellRef = XLSX.utils.encode_cell({ c: 10, r: idx + 1 });
          if (ws[cellRef]) {
            ws[cellRef].l = { Target: cert.imageUrl, Tooltip: "Click to View Certificate" };
          }
        }
      });
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });

    const branchFileName = selectedBranch === 'All' ? 'All_Branches' : selectedBranch.replace(/[^a-z0-9_-]/gi, '_');
    const yearFileName = selectedYear === 'All' ? 'All_Years' : `Year_${selectedYear.replace(/[^a-z0-9_-]/gi, '_')}`;
    XLSX.writeFile(wb, `Student_Certificates_${branchFileName}_${yearFileName}.xlsx`);

    // Mark new ones as downloaded
    try {
      const batch = writeBatch(db);
      let updatedCount = 0;
      filteredCerts.forEach(c => {
        if (c.status !== 'Downloaded') {
          batch.update(doc(db, 'certificates', c.id), { status: 'Downloaded' });
          updatedCount++;
        }
      });
      if (updatedCount > 0) {
        await batch.commit();
      }
    } catch (err) {
      console.error("Failed to update status", err);
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            Student Certificates Vault
          </h1>
          <p style={{ color: '#888' }}>Browse and download certificates by branch and year.</p>
        </div>
        <button onClick={handleExport} disabled={filteredCerts.length === 0} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0.75rem 1.5rem', background: '#F72568', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: filteredCerts.length ? 'pointer' : 'not-allowed', opacity: filteredCerts.length ? 1 : 0.55, boxShadow: '0 4px 12px rgba(247, 37, 104, 0.2)' }}>
          <FileSpreadsheet size={18} /> Download Excel
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1rem', marginBottom: '1rem' }}>
        <strong style={{ color: '#555', fontSize: '0.85rem' }}>Organize certificates:</strong>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#666', fontSize: '0.85rem' }}>
          Department / Branch
          <select value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value)} style={{ padding: '0.55rem 0.75rem', border: '1px solid #eee', borderRadius: 8, background: '#fff', color: '#333' }}>
            <option value="All">All Branches</option>
            {branchOptions.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
          </select>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#666', fontSize: '0.85rem' }}>
          Year
          <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} style={{ padding: '0.55rem 0.75rem', border: '1px solid #eee', borderRadius: 8, background: '#fff', color: '#333' }}>
            <option value="All">All Years</option>
            {yearOptions.map((year) => <option key={year} value={year}>{year === 'N/A' ? 'Unspecified' : `Year ${year}`}</option>)}
          </select>
        </label>
        <span style={{ marginLeft: 'auto', color: '#888', fontSize: '0.82rem' }}>
          Showing {filteredCerts.length} of {certs.length} certificates
        </span>
      </div>

      {previewImage && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }} onClick={() => setPreviewImage(null)}>
          <img src={previewImage} alt="Preview" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#aaa' }}>Loading certificates...</div>
      ) : certs.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0', color: '#aaa' }}>
          No certificates have been uploaded by students yet.
        </div>
      ) : filteredCerts.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 14, padding: '3rem', textAlign: 'center', border: '1px solid #f0f0f0', color: '#aaa' }}>
          No certificates match the selected branch and year.
        </div>
      ) : (
        <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '3fr 2.5fr 1fr 140px', padding: '0.75rem 1.25rem', background: '#fafafa', borderBottom: '1px solid #f0f0f0', fontSize: '0.75rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            <span>Activity</span>
            <span>Student Details</span>
            <span>Date</span>
            <span>Actions</span>
          </div>
          
          {filteredCerts.map((cert, i) => (
            <div key={cert.id} style={{ display: 'grid', gridTemplateColumns: '3fr 2.5fr 1fr 140px', padding: '1rem 1.25rem', borderBottom: '1px solid #fafafa', alignItems: 'center', animation: `fadeIn 0.3s ease ${i * 0.03}s forwards`, opacity: 0, transition: 'background 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              
              {/* Activity Sentence */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fdf2f8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Award size={20} color="#F72568" />
                </div>
                <div style={{ fontSize: '0.9rem', color: '#333', lineHeight: 1.4 }}>
                  <span style={{ fontWeight: 700, color: '#F72568' }}>{cert.studentEmail}</span> uploaded a <strong>{cert.category}</strong> certificate for <strong>{cert.title}</strong> issued by {cert.issuer}.
                  <div style={{ marginTop: 4 }}>
                    {cert.status === 'Downloaded' ? (
                      <span style={{ fontSize: '0.7rem', background: '#f3f4f6', color: '#6b7280', padding: '2px 6px', borderRadius: 10, fontWeight: 600 }}>DOWNLOADED</span>
                    ) : (
                      <span style={{ fontSize: '0.7rem', background: '#dcfce7', color: '#16a34a', padding: '2px 6px', borderRadius: 10, fontWeight: 600 }}>NEW</span>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Student Details */}
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#111', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <User size={13} color="#888" /> {cert.studentName}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#666', display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <GraduationCap size={13} color="#888" /> Yr {cert.studentYear} • {cert.studentBranch}
                </div>
              </div>

              {/* Date */}
              <div style={{ fontSize: '0.8rem', color: '#888' }}>
                {new Date(cert.createdAt?.toMillis() || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => setPreviewImage(cert.imageUrl)} title="View" style={{ background: '#f0f9ff', color: '#0ea5e9', border: 'none', padding: '6px 8px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                  <Eye size={16} />
                </button>
                <a href={cert.imageUrl} download target="_blank" rel="noreferrer" title="Download" style={{ background: '#f0fdf4', color: '#22c55e', padding: '6px 8px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                  <Download size={16} />
                </a>
                <button onClick={() => handlePrint(cert.imageUrl)} title="Print" style={{ background: '#f5f3ff', color: '#8b5cf6', border: 'none', padding: '6px 8px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                  <Printer size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
