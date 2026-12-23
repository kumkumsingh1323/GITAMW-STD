import { useAuth } from '../../auth/AuthContext';
import { FileText, Calendar, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AcademicAnalytics from '../../components/AcademicAnalytics';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  return (
    <div className="animate-fade-in" style={{ maxWidth: 1200 }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: '0.25rem' }}>Faculty Dashboard</h1>
        <p style={{ color: '#888' }}>Welcome back, {user?.name}</p>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }} className="hover-lift">
          <div style={{ width: 48, height: 48, borderRadius: 10, background: '#f0fdf4', color: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Calendar size={24} /></div>
          <div><p style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600 }}>Classes Today</p><h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>0</h3></div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }} className="hover-lift">
          <div style={{ width: 48, height: 48, borderRadius: 10, background: '#fef2f2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><FileText size={24} /></div>
          <div><p style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600 }}>Assignments to Grade</p><h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>0</h3></div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 12, padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }} className="hover-lift">
          <div style={{ width: 48, height: 48, borderRadius: 10, background: '#FFF7FA', color: '#F72568', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bell size={24} /></div>
          <div><p style={{ fontSize: '0.8rem', color: '#888', fontWeight: 600 }}>Announcements</p><h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>0</h3></div>
        </div>
      </div>

      <AcademicAnalytics scope="faculty" />
      
      <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 14, padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>Quick Actions</h3>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn-primary" onClick={() => navigate('/faculty/events')}>Post Announcement</button>
          <button className="btn-outline" onClick={() => navigate('/faculty/materials')}>Upload Study Material</button>
          <button className="btn-outline" onClick={() => navigate('/faculty/assignments')}>Create Assignment</button>
        </div>
      </div>
    </div>
  );
}
