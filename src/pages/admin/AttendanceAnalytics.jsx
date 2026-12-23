import { useState, useEffect } from 'react';
import { db } from '../../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  Calendar, Users, TrendingDown, TrendingUp, Minus,
  Search, BarChart2, Award, AlertCircle, ChevronDown, ChevronUp,
  Download
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend
} from 'recharts';

export default function AdminAttendanceAnalytics() {
  const [allRecords, setAllRecords] = useState([]);
  const [allFiles, setAllFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [sortBy, setSortBy] = useState('asc'); // 'asc' | 'desc'
  const [expandedMonth, setExpandedMonth] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'students' | 'months'

  useEffect(() => {
    const unsubRecords = onSnapshot(collection(db, 'attendance_records'), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setAllRecords(data);
      setLoading(false);
    });
    const unsubFiles = onSnapshot(collection(db, 'attendance_files'), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setAllFiles(data);
    });
    return () => { unsubRecords(); unsubFiles(); };
  }, []);

  const months = [...new Set(allRecords.map(r => r.monthName))].sort();
  const branches = [...new Set(allRecords.map(r => r.targetBranch).filter(Boolean))];

  // Filtered records
  const filtered = allRecords.filter(r => {
    const matchSearch = !searchQ ||
      r.rollNo?.toLowerCase().includes(searchQ.toLowerCase()) ||
      (r.studentName || '').toLowerCase().includes(searchQ.toLowerCase());
    const matchMonth = selectedMonth === 'All' || r.monthName === selectedMonth;
    const matchBranch = selectedBranch === 'All' || r.targetBranch === selectedBranch;
    return matchSearch && matchMonth && matchBranch;
  });

  // Group by rollNo
  const studentMap = {};
  filtered.forEach(r => {
    if (!studentMap[r.rollNo]) {
      studentMap[r.rollNo] = { rollNo: r.rollNo, name: r.studentName, branch: r.targetBranch, records: [] };
    }
    studentMap[r.rollNo].records.push(r);
  });
  const students = Object.values(studentMap).map(s => ({
    ...s,
    avg: Math.round(s.records.reduce((a, r) => a + r.percentage, 0) / s.records.length)
  })).sort((a, b) => sortBy === 'asc' ? a.avg - b.avg : b.avg - a.avg);

  // Summary stats
  const totalStudents = Object.keys(studentMap).length;
  const below75 = students.filter(s => s.avg < 75).length;
  const between75_85 = students.filter(s => s.avg >= 75 && s.avg < 85).length;
  const above85 = students.filter(s => s.avg >= 85).length;
  const overallAvg = students.length > 0
    ? Math.round(students.reduce((a, s) => a + s.avg, 0) / students.length)
    : 0;

  // Chart data — month-wise average
  const monthChartData = months.map(m => {
    const monthRecs = allRecords.filter(r => r.monthName === m);
    const avg = monthRecs.length > 0
      ? Math.round(monthRecs.reduce((a, r) => a + r.percentage, 0) / monthRecs.length)
      : 0;
    return { name: m.replace(' Attendance', '').replace(' 2026', '').replace(' 2025', ''), avg, count: monthRecs.length };
  });

  // Pie chart
  const pieData = [
    { name: 'Below 75%', value: below75, color: '#ef4444' },
    { name: '75% – 85%', value: between75_85, color: '#f59e0b' },
    { name: 'Above 85%', value: above85, color: '#22c55e' },
  ].filter(d => d.value > 0);

  const getStatusColor = (pct) => pct >= 85 ? '#22c55e' : pct >= 75 ? '#f59e0b' : '#ef4444';
  const getStatusBg = (pct) => pct >= 85 ? '#f0fdf4' : pct >= 75 ? '#fefce8' : '#fef2f2';

  const exportCSV = () => {
    const rows = [['Roll No', 'Name', 'Branch', 'Month', 'Attendance%']];
    filtered.forEach(r => rows.push([r.rollNo, r.studentName || '', r.targetBranch || '', r.monthName, r.percentage]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'attendance_report.csv'; a.click();
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            <Calendar size={22} style={{ verticalAlign: 'middle', marginRight: 8, color: '#F72568' }} />
            Attendance Analytics
          </h1>
          <p style={{ color: '#888', margin: 0 }}>Real-time student attendance data from faculty uploads</p>
        </div>
        <button onClick={exportCSV} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.6rem 1.2rem', background: '#fff', border: '1px solid #e0e0e0', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', color: '#555' }}>
          <Download size={15} /> Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: '#f5f5f5', borderRadius: 10, padding: '0.25rem', width: 'fit-content' }}>
        {[
          { key: 'overview', label: 'Overview', icon: <BarChart2 size={15} /> },
          { key: 'students', label: 'Student List', icon: <Users size={15} /> },
          { key: 'months', label: 'Month-wise', icon: <Calendar size={15} /> },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '0.5rem 1.1rem', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 600, fontSize: '0.85rem',
            background: activeTab === tab.key ? '#fff' : 'transparent',
            color: activeTab === tab.key ? '#F72568' : '#666',
            boxShadow: activeTab === tab.key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s'
          }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Students', val: totalStudents, color: '#3b82f6', bg: '#eff6ff', icon: <Users size={20} /> },
          { label: 'Overall Avg', val: `${overallAvg}%`, color: overallAvg >= 75 ? '#22c55e' : '#ef4444', bg: overallAvg >= 75 ? '#f0fdf4' : '#fef2f2', icon: <BarChart2 size={20} /> },
          { label: 'Below 75%', val: below75, color: '#ef4444', bg: '#fef2f2', icon: <TrendingDown size={20} /> },
          { label: '75% – 85%', val: between75_85, color: '#f59e0b', bg: '#fefce8', icon: <Minus size={20} /> },
          { label: 'Above 85%', val: above85, color: '#22c55e', bg: '#f0fdf4', icon: <TrendingUp size={20} /> },
        ].map(card => (
          <div key={card.label} style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 42, height: 42, borderRadius: 9, background: card.bg, color: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{card.icon}</div>
            <div>
              <p style={{ fontSize: '0.72rem', color: '#888', fontWeight: 600, margin: 0, textTransform: 'uppercase', letterSpacing: 0.5 }}>{card.label}</p>
              <p style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0, color: card.color }}>{card.val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.5rem' }}>
          {/* Month-wise Bar Chart */}
          <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Month-wise Average Attendance</h3>
            {monthChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={monthChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#888' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#888' }} unit="%" />
                  <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Bar dataKey="avg" radius={[6, 6, 0, 0]}>
                    {monthChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.avg >= 85 ? '#22c55e' : entry.avg >= 75 ? '#f59e0b' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa' }}>
                No data yet
              </div>
            )}
          </div>

          {/* Pie Chart */}
          <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Attendance Distribution</h3>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa' }}>
                No data yet
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDENTS TAB */}
      {activeTab === 'students' && (
        <div style={{ background: '#fff', borderRadius: 12, padding: '1.5rem', border: '1px solid #eee' }}>
          {/* Filters */}
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f5f5f5', borderRadius: 8, padding: '0.6rem 1rem', flex: '1 1 200px' }}>
              <Search size={16} color="#aaa" />
              <input type="text" placeholder="Search Roll No or Name..." value={searchQ} onChange={e => setSearchQ(e.target.value)} style={{ border: 'none', background: 'none', outline: 'none', fontSize: '0.9rem', color: '#333', width: '100%' }} />
            </div>
            <select value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} style={{ padding: '0.6rem 1rem', border: '1px solid #eee', borderRadius: 8, fontSize: '0.85rem', background: '#fff', color: '#555' }}>
              <option value="All">All Months</option>
              {months.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)} style={{ padding: '0.6rem 1rem', border: '1px solid #eee', borderRadius: 8, fontSize: '0.85rem', background: '#fff', color: '#555' }}>
              <option value="All">All Branches</option>
              {branches.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
            <button onClick={() => setSortBy(s => s === 'asc' ? 'desc' : 'asc')} style={{ padding: '0.6rem 1rem', border: '1px solid #eee', borderRadius: 8, fontSize: '0.85rem', background: '#fff', cursor: 'pointer', color: '#555', display: 'flex', alignItems: 'center', gap: 6 }}>
              {sortBy === 'asc' ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
              Sort {sortBy === 'asc' ? 'Lowest First' : 'Highest First'}
            </button>
          </div>

          {loading ? (
            <p style={{ textAlign: 'center', color: '#aaa', padding: '2rem' }}>Loading...</p>
          ) : students.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <AlertCircle size={40} style={{ color: '#ddd', marginBottom: '1rem' }} />
              <p style={{ color: '#aaa' }}>No attendance data found. Faculty must upload Excel sheets with student Roll Numbers.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #f0f0f0' }}>
                    {['Roll No', 'Name', 'Branch', 'Months', 'Avg Attendance', 'Status'].map(h => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', color: '#888', fontWeight: 700, fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map((s, i) => (
                    <tr key={s.rollNo} style={{ borderBottom: '1px solid #f5f5f5', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 700, color: '#111' }}>{s.rollNo}</td>
                      <td style={{ padding: '10px 14px', color: '#555' }}>{s.name || '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#666' }}>
                        <span style={{ padding: '2px 8px', borderRadius: 5, fontSize: '0.75rem', fontWeight: 600, background: '#f0f0f0', color: '#555' }}>{s.branch || '—'}</span>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#888', textAlign: 'center' }}>{s.records.length}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 8, background: '#f0f0f0', borderRadius: 4, overflow: 'hidden', maxWidth: 80 }}>
                            <div style={{ width: `${s.avg}%`, height: '100%', background: getStatusColor(s.avg), borderRadius: 4, transition: 'width 0.6s' }} />
                          </div>
                          <span style={{ fontWeight: 700, color: getStatusColor(s.avg), minWidth: 42 }}>{s.avg}%</span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600, background: getStatusBg(s.avg), color: getStatusColor(s.avg) }}>
                          {s.avg >= 85 ? <><Award size={12} /> Excellent</> : s.avg >= 75 ? <><Minus size={12} /> OK</> : <><AlertCircle size={12} /> Low ⚠️</>}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MONTHS TAB */}
      {activeTab === 'months' && (
        <div style={{ background: '#fff', borderRadius: 12, padding: '1.5rem', border: '1px solid #eee' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Month-wise Attendance Breakdown</h3>
          {allFiles.length === 0 ? (
            <p style={{ color: '#aaa', textAlign: 'center', padding: '2rem' }}>No attendance sheets uploaded yet.</p>
          ) : allFiles.map(file => {
            const fileRecords = allRecords.filter(r => r.attendanceFileId === file.id);
            const isExpanded = expandedMonth === file.id;
            const avgPct = fileRecords.length > 0 ? Math.round(fileRecords.reduce((a, r) => a + r.percentage, 0) / fileRecords.length) : null;
            return (
              <div key={file.id} style={{ marginBottom: '1rem', border: '1px solid #eee', borderRadius: 10, overflow: 'hidden' }}>
                <div onClick={() => setExpandedMonth(isExpanded ? null : file.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', background: '#fafafa', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Calendar size={16} color="#F72568" />
                    <span style={{ fontWeight: 700 }}>{file.monthName}</span>
                    <span style={{ fontSize: '0.8rem', color: '#888' }}>by {file.uploaderName}</span>
                    <span style={{ fontSize: '0.8rem', color: '#aaa' }}>| {file.targetBranch} | Yr {file.targetYear} | Sem {file.targetSemester}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {fileRecords.length > 0 && <span style={{ fontSize: '0.82rem', color: '#666' }}>{fileRecords.length} students</span>}
                    {avgPct !== null && <span style={{ fontWeight: 700, color: getStatusColor(avgPct) }}>Avg: {avgPct}%</span>}
                    {isExpanded ? <ChevronUp size={16} color="#aaa" /> : <ChevronDown size={16} color="#aaa" />}
                  </div>
                </div>
                {isExpanded && (
                  <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                    {fileRecords.length === 0 ? (
                      <p style={{ padding: '1rem', color: '#aaa', margin: 0 }}>No student-level data (PDF/no Excel uploaded). Students can view the file.</p>
                    ) : (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                        <thead>
                          <tr style={{ borderBottom: '2px solid #f0f0f0' }}>
                            {['Roll No', 'Name', 'Attendance %', 'Status'].map(h => (
                              <th key={h} style={{ padding: '9px 14px', textAlign: 'left', color: '#888', fontWeight: 700, fontSize: '0.78rem' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {fileRecords.sort((a, b) => a.percentage - b.percentage).map((r, i) => (
                            <tr key={r.id} style={{ borderBottom: '1px solid #f5f5f5', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                              <td style={{ padding: '8px 14px', fontWeight: 700 }}>{r.rollNo}</td>
                              <td style={{ padding: '8px 14px', color: '#555' }}>{r.studentName || '—'}</td>
                              <td style={{ padding: '8px 14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{ width: 60, height: 6, background: '#f0f0f0', borderRadius: 3, overflow: 'hidden' }}>
                                    <div style={{ width: `${r.percentage}%`, height: '100%', background: getStatusColor(r.percentage), borderRadius: 3 }} />
                                  </div>
                                  <span style={{ fontWeight: 700, color: getStatusColor(r.percentage) }}>{r.percentage}%</span>
                                </div>
                              </td>
                              <td style={{ padding: '8px 14px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 9px', borderRadius: 5, fontSize: '0.73rem', fontWeight: 600, background: getStatusBg(r.percentage), color: getStatusColor(r.percentage) }}>
                                  {r.percentage >= 85 ? 'Excellent' : r.percentage >= 75 ? 'OK' : '⚠️ Low'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
