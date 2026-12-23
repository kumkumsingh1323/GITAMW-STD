import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Award, CalendarCheck2, Search, Users } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { db } from '../firebase';
import './AcademicAnalytics.css';

const normalizeRollNo = (rollNo) => String(rollNo || '').trim().toUpperCase();

const getPercentage = (record) => {
  const percentage = Number(record.percentage);
  if (Number.isFinite(percentage)) return percentage;
  const marks = Number(record.marks);
  const totalMarks = Number(record.totalMarks);
  return Number.isFinite(marks) && Number.isFinite(totalMarks) && totalMarks > 0
    ? (marks / totalMarks) * 100
    : null;
};

const getAttendancePercentage = (records) => {
  const hasDayCounts = records.every((record) => (
    Number.isFinite(Number(record.presentDays)) &&
    Number(record.presentDays) >= 0 &&
    Number.isFinite(Number(record.totalWorkingDays)) &&
    Number(record.totalWorkingDays) > 0
  ));

  if (hasDayCounts) {
    const presentDays = records.reduce((sum, record) => sum + Number(record.presentDays), 0);
    const workingDays = records.reduce((sum, record) => sum + Number(record.totalWorkingDays), 0);
    return workingDays ? (presentDays / workingDays) * 100 : null;
  }

  const percentages = records.map(getPercentage).filter((value) => value !== null);
  return percentages.length
    ? percentages.reduce((sum, value) => sum + value, 0) / percentages.length
    : null;
};

const formatPercentage = (value) => `${value.toFixed(1).replace(/\.0$/, '')}%`;

export default function AcademicAnalytics({ scope, students = [] }) {
  const { user } = useAuth();
  const [marks, setMarks] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState({ marks: false, attendance: false });
  const [errors, setErrors] = useState({});
  const [branchFilter, setBranchFilter] = useState('All');
  const [search, setSearch] = useState('');
  const isAdmin = scope === 'admin';

  useEffect(() => {
    if (!isAdmin && !user?.uid) {
      setLoading(false);
      setLoaded({ marks: true, attendance: true });
      return undefined;
    }

    setLoading(true);
    setLoaded({ marks: false, attendance: false });
    setErrors({});

    const marksRef = collection(db, 'marks_records');
    const attendanceRef = collection(db, 'attendance_records');
    const marksQuery = isAdmin
      ? marksRef
      : query(marksRef, where('uploaderId', '==', user.uid));
    const attendanceQuery = isAdmin
      ? attendanceRef
      : query(attendanceRef, where('uploaderId', '==', user.uid));

    const unsubscribeMarks = onSnapshot(marksQuery, (snapshot) => {
      setMarks(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
      setErrors((current) => ({ ...current, marks: '' }));
      setLoaded((current) => ({ ...current, marks: true }));
    }, (error) => {
      setErrors((current) => ({ ...current, marks: error.message }));
      setLoaded((current) => ({ ...current, marks: true }));
    });

    const unsubscribeAttendance = onSnapshot(attendanceQuery, (snapshot) => {
      setAttendance(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
      setErrors((current) => ({ ...current, attendance: '' }));
      setLoaded((current) => ({ ...current, attendance: true }));
    }, (error) => {
      setErrors((current) => ({ ...current, attendance: error.message }));
      setLoaded((current) => ({ ...current, attendance: true }));
    });

    return () => {
      unsubscribeMarks();
      unsubscribeAttendance();
    };
  }, [isAdmin, user?.uid]);

  useEffect(() => {
    setLoading(!(loaded.marks && loaded.attendance));
  }, [loaded]);

  const studentsByRollNo = useMemo(() => {
    const profiles = new Map();
    students.forEach((student) => {
      const rollNo = normalizeRollNo(student.rollNo);
      if (rollNo) profiles.set(rollNo, student);
    });
    return profiles;
  }, [students]);

  const getBranch = useCallback((record) => {
    const branch = String(record.targetBranch || '').trim();
    if (branch && branch !== 'All') return branch;
    const profile = studentsByRollNo.get(normalizeRollNo(record.rollNo));
    return profile?.dept || profile?.department || branch || 'Unknown';
  }, [studentsByRollNo]);

  const branches = useMemo(() => [...new Set(
    [...marks, ...attendance]
      .map(getBranch)
      .filter((branch) => branch && branch !== 'All' && branch !== 'Unknown')
  )].sort(), [marks, attendance, getBranch]);

  const matchesFilters = useCallback((record) => {
    const branch = getBranch(record);
    const rollNo = normalizeRollNo(record.rollNo);
    const profile = studentsByRollNo.get(rollNo);
    const name = record.studentName || record.name || profile?.name || '';
    const matchesBranch = branchFilter === 'All' || branch === branchFilter;
    const matchesSearch = !search ||
      rollNo.toLowerCase().includes(search.toLowerCase()) ||
      name.toLowerCase().includes(search.toLowerCase());
    return matchesBranch && matchesSearch;
  }, [branchFilter, getBranch, search, studentsByRollNo]);

  const rankedMarks = useMemo(() => {
    const groups = new Map();
    marks.filter(matchesFilters).forEach((record) => {
      const percentage = getPercentage(record);
      if (!normalizeRollNo(record.rollNo) || percentage === null) return;
      const branch = getBranch(record);
      const key = [
        branch,
        record.targetYear || '',
        record.targetSemester || '',
        record.examName || 'Exam',
        record.subject || 'Subject',
      ].join('|');
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          branch,
          examName: record.examName || 'Exam',
          subject: record.subject || 'Subject',
          students: [],
        });
      }
      const profile = studentsByRollNo.get(normalizeRollNo(record.rollNo));
      groups.get(key).students.push({
        ...record,
        percentage,
        studentName: record.studentName || record.name || profile?.name || '—',
      });
    });

    return [...groups.values()]
      .map((group) => ({
        ...group,
        students: group.students.sort((a, b) => (
          b.percentage - a.percentage ||
          normalizeRollNo(a.rollNo).localeCompare(normalizeRollNo(b.rollNo))
        )),
      }))
      .sort((a, b) => (
        a.branch.localeCompare(b.branch) ||
        a.examName.localeCompare(b.examName) ||
        a.subject.localeCompare(b.subject)
      ));
  }, [marks, getBranch, matchesFilters, studentsByRollNo]);

  const rankedAttendance = useMemo(() => {
    const groups = new Map();
    attendance.filter(matchesFilters).forEach((record) => {
      const rollNo = normalizeRollNo(record.rollNo);
      if (!rollNo) return;
      const branch = getBranch(record);
      const key = `${branch}|${rollNo}`;
      if (!groups.has(key)) {
        const profile = studentsByRollNo.get(rollNo);
        groups.set(key, {
          key,
          rollNo,
          branch,
          studentName: record.studentName || record.name || profile?.name || '—',
          records: [],
        });
      }
      groups.get(key).records.push(record);
    });

    return [...groups.values()]
      .map((student) => ({
        ...student,
        percentage: getAttendancePercentage(student.records),
      }))
      .filter((student) => student.percentage !== null)
      .sort((a, b) => (
        b.percentage - a.percentage ||
        a.branch.localeCompare(b.branch) ||
        a.rollNo.localeCompare(b.rollNo)
      ));
  }, [attendance, getBranch, matchesFilters, studentsByRollNo]);

  const studentCount = new Set([
    ...rankedMarks.flatMap((group) => group.students.map((record) => `${group.branch}|${normalizeRollNo(record.rollNo)}`)),
    ...rankedAttendance.map((student) => `${student.branch}|${student.rollNo}`),
  ]).size;
  const highestMark = rankedMarks.reduce((highest, group) => (
    group.students.reduce((groupHighest, record) => Math.max(groupHighest, record.percentage), highest)
  ), 0);
  const highestAttendance = rankedAttendance[0]?.percentage ?? null;
  const errorMessages = Object.values(errors).filter(Boolean);

  return (
    <section className="academic-analytics" aria-labelledby={`${scope}-academic-analytics-title`}>
      <header className="academic-analytics-header">
        <div>
          <h2 id={`${scope}-academic-analytics-title`}>Academic Performance Insights</h2>
          <p>
            {isAdmin
              ? 'Live rankings across branches from published marks and attendance.'
              : 'Live rankings from marks and attendance records you published.'}
            {' '}Percentages are calculated from the uploaded records.
          </p>
        </div>
        <label className="academic-analytics-filter">
          <span>Branch</span>
          <select value={branchFilter} onChange={(event) => setBranchFilter(event.target.value)}>
            <option value="All">All branches</option>
            {branches.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
          </select>
        </label>
      </header>

      <label className="academic-analytics-search">
        <Search size={17} aria-hidden="true" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search students by name or roll number"
          aria-label="Search students by name or roll number"
        />
      </label>

      {errorMessages.length > 0 && (
        <p className="academic-analytics-error" role="alert">
          Could not load all analytics: {errorMessages.join(' ')}
        </p>
      )}

      <div className="academic-analytics-summary">
        <div><Users size={19} /><span>Students ranked</span><strong>{loading ? '…' : studentCount}</strong></div>
        <div><Award size={19} /><span>Highest marks</span><strong>{loading || !rankedMarks.length ? '—' : formatPercentage(highestMark)}</strong></div>
        <div><CalendarCheck2 size={19} /><span>Highest attendance</span><strong>{loading || highestAttendance === null ? '—' : formatPercentage(highestAttendance)}</strong></div>
      </div>

      {loading ? (
        <p className="academic-analytics-empty">Loading published student records…</p>
      ) : (
        <div className="academic-analytics-rankings">
          <section className="academic-ranking-section">
            <h3>Marks rankings <span>{rankedMarks.reduce((count, group) => count + group.students.length, 0)} records</span></h3>
            {rankedMarks.length === 0 ? (
              <p className="academic-analytics-empty">No published marks match these filters.</p>
            ) : rankedMarks.map((group) => (
              <div className="academic-ranking-group" key={group.key}>
                <h4>{group.examName} · {group.subject}<small>{group.branch}</small></h4>
                <div className="academic-ranking-table-wrap">
                  <table className="academic-ranking-table">
                    <thead><tr><th>Rank</th><th>Roll number</th><th>Student</th><th>Marks</th><th>Percentage</th></tr></thead>
                    <tbody>{group.students.map((record, index) => (
                      <tr key={record.id}>
                        <td>{index + 1}</td>
                        <td>{normalizeRollNo(record.rollNo)}</td>
                        <td>{record.studentName}</td>
                        <td>{record.marks ?? '—'} / {record.totalMarks ?? '—'}</td>
                        <td><strong>{formatPercentage(record.percentage)}</strong></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            ))}
          </section>

          <section className="academic-ranking-section">
            <h3>Attendance rankings <span>{rankedAttendance.length} students</span></h3>
            {rankedAttendance.length === 0 ? (
              <p className="academic-analytics-empty">No published attendance matches these filters.</p>
            ) : (
              <div className="academic-ranking-table-wrap">
                <table className="academic-ranking-table">
                  <thead><tr><th>Rank</th><th>Roll number</th><th>Student</th><th>Branch</th><th>Average</th><th>Records</th></tr></thead>
                  <tbody>{rankedAttendance.map((student, index) => (
                    <tr key={student.key}>
                      <td>{index + 1}</td>
                      <td>{student.rollNo}</td>
                      <td>{student.studentName}</td>
                      <td>{student.branch}</td>
                      <td><strong>{formatPercentage(student.percentage)}</strong></td>
                      <td>{student.records.length}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
