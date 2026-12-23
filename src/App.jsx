import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';

// Public Pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const AccessRestricted = lazy(() => import('./pages/AccessRestricted'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const AcademicsPage = lazy(() => import('./pages/public/AcademicsPage'));
const CampusLifePage = lazy(() => import('./pages/public/CampusLifePage'));
const EventsPage = lazy(() => import('./pages/public/EventsPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));

// Student
const StudentLayout = lazy(() => import('./layouts/StudentLayout'));
const StudentDashboard = lazy(() => import('./pages/student/Dashboard'));
const Certificates = lazy(() => import('./pages/student/Certificates'));
const Hackathons = lazy(() => import('./pages/student/Hackathons'));
const Events = lazy(() => import('./pages/student/Events'));
const Materials = lazy(() => import('./pages/student/Materials'));
const Performance = lazy(() => import('./pages/student/Performance'));
const Profile = lazy(() => import('./pages/student/Profile'));
const Timetable = lazy(() => import('./pages/student/Timetable'));
const Attendance = lazy(() => import('./pages/student/Attendance'));
const Assignments = lazy(() => import('./pages/student/Assignments'));
const Messages = lazy(() => import('./pages/common/Messages'));
const Settings = lazy(() => import('./pages/common/Settings'));
const Projects = lazy(() => import('./pages/student/Projects'));
const Internships = lazy(() => import('./pages/student/Internships'));
const CareerGrowth = lazy(() => import('./pages/student/CareerGrowth'));
const Subjects = lazy(() => import('./pages/student/Subjects'));

// Faculty
const FacultyLayout = lazy(() => import('./layouts/FacultyLayout'));
const FacultyDashboard = lazy(() => import('./pages/faculty/Dashboard'));
const FacultyEvents = lazy(() => import('./pages/faculty/Events'));
const FacultyProfile = lazy(() => import('./pages/faculty/Profile'));
const UploadHub = lazy(() => import('./pages/faculty/UploadHub'));
const FacultyTimetable = lazy(() => import('./pages/faculty/Timetable'));
const FacultyAttendance = lazy(() => import('./pages/faculty/AttendanceUpload'));
const MarksUpload = lazy(() => import('./pages/faculty/MarksUpload'));

// Admin
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminUploadHub = lazy(() => import('./pages/admin/UploadHub'));
const AdminActivityMonitor = lazy(() => import('./pages/admin/ActivityMonitor'));
const AdminCertificates = lazy(() => import('./pages/admin/Certificates'));
const AdminProfile = lazy(() => import('./pages/admin/Profile'));
const AdminAttendanceAnalytics = lazy(() => import('./pages/admin/AttendanceAnalytics'));
const AdminUserManagement = lazy(() => import('./pages/admin/UserManagement'));
const AdminEvents = lazy(() => import('./pages/admin/Events'));

function PageLoader() {
  return <div style={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>Loading...</div>;
}

function ComingSoon({ page }) {
  return (
    <div style={{ padding: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem', height: '60vh' }} className="animate-fade-in">
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#aaa' }}>🚧 {page}</h2>
      <p style={{ color: '#666' }}>This page is under development. Coming soon!</p>
    </div>
  );
}

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/academics" element={<AcademicsPage />} />
      <Route path="/campus-life" element={<CampusLifePage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/career" element={<Navigate to="/student/career" replace />} />


      {/* Student Routes */}
      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="assignments" element={<Assignments />} />
          <Route path="performance" element={<Performance />} />
          <Route path="timetable" element={<Timetable />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="materials" element={<Materials />} />
          <Route path="achievements" element={<ComingSoon page="Achievements" />} />
          <Route path="certificates" element={<Certificates />} />
          <Route path="hackathons" element={<Hackathons />} />
          <Route path="events" element={<Events />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<Settings />} />
          <Route path="internships" element={<Internships />} />
          <Route path="projects" element={<Projects />} />
          <Route path="clubs" element={<ComingSoon page="Clubs" />} />
          <Route path="profile" element={<Profile />} />
          <Route path="career" element={<CareerGrowth />} />
        </Route>
      </Route>

      {/* Faculty Routes */}
      <Route element={<ProtectedRoute allowedRoles={['faculty']} />}>
        <Route path="/faculty" element={<FacultyLayout />}>
          <Route index element={<FacultyDashboard />} />
          <Route path="events" element={<FacultyEvents />} />
          <Route path="materials" element={<UploadHub />} />
          <Route path="assignments" element={<UploadHub />} />
          <Route path="hackathons" element={<UploadHub />} />
          <Route path="internships" element={<UploadHub />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<Settings />} />
          <Route path="timetable" element={<FacultyTimetable />} />
          <Route path="attendance" element={<FacultyAttendance />} />
          <Route path="marks" element={<MarksUpload />} />
          <Route path="profile" element={<FacultyProfile />} />
          <Route path="*" element={<ComingSoon page="Faculty Module" />} />
        </Route>
      </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="attendance" element={<AdminAttendanceAnalytics />} />
            <Route path="publish" element={<AdminUploadHub />} />
            <Route path="events" element={<AdminEvents />} />
            <Route path="activity" element={<AdminActivityMonitor />} />
            <Route path="certificates" element={<AdminCertificates />} />
            <Route path="messages" element={<Messages />} />
            <Route path="settings" element={<Settings />} />
            <Route path="users" element={<AdminUserManagement />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="*" element={<ComingSoon page="Admin Module" />} />
          </Route>
        </Route>

      <Route path="/access-restricted" element={<AccessRestricted />} />
      <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default App;
