import { Link, matchPath, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import Button from './components/Button.jsx';
import Login from './pages/Login.jsx';
import TeacherDashboard from './pages/TeacherDashboard.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import ClassDetail from './pages/ClassDetail.jsx';
import SessionDetail from './pages/SessionDetail.jsx';
import Checkin from './pages/Checkin.jsx';
import AssignmentDetail from './pages/AssignmentDetail.jsx';
import MyGrades from './pages/MyGrades.jsx';

function AppRoutes() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const home = user?.role === 'teacher' ? '/teacher' : '/student';

  if (!user) {
    const query = location.pathname === '/student' ? location.search : '';
    return location.pathname === '/login' ? <Login /> : <Navigate to={`/login${query}`} replace />;
  }
  const teacherClass = user.role === 'teacher' && ['/teacher/classes/:id', '/teacher/sessions/:id']
    .some((path) => matchPath(path, location.pathname));
  const studentCheckin = user.role === 'student' && location.pathname === '/student/checkin';
  const studentClass = user.role === 'student' && ['/student/classes/:id', '/student/classes/:id/grades']
    .some((path) => matchPath(path, location.pathname));
  if (location.pathname !== home && !teacherClass && !studentCheckin && !studentClass
      && !matchPath('/assignments/:id', location.pathname)) {
    const query = home === '/student' && location.pathname === '/login' ? location.search : '';
    return <Navigate to={`${home}${query}`} replace />;
  }
  return (
    <>
      <header className="border-b bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link className="inline-flex min-h-11 items-center font-semibold text-primary" to={home}>Điểm danh ICTU</Link>
          <details key={location.pathname} className="relative sm:hidden">
            <summary className="flex min-h-11 cursor-pointer items-center rounded-button border px-3" aria-label="Menu điều hướng">☰ Menu</summary>
            <nav className="absolute right-0 z-30 mt-2 grid w-48 gap-2 rounded-card border bg-white p-3 shadow">
              <Link className="inline-flex min-h-11 items-center text-primary" to={home}>Danh sách lớp</Link>
              <Button onClick={logout}>Đăng xuất</Button>
            </nav>
          </details>
          <div className="hidden flex-wrap items-center gap-3 sm:flex">
            <span className="break-all text-sm">{user.fullName}</span>
            <Button onClick={logout}>Đăng xuất</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/classes/:id" element={<ClassDetail />} />
          <Route path="/teacher/sessions/:id" element={<SessionDetail />} />
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/checkin" element={<Checkin />} />
          <Route path="/student/classes/:id" element={<ClassDetail />} />
          <Route path="/student/classes/:id/grades" element={<MyGrades />} />
          <Route path="/assignments/:id" element={<AssignmentDetail />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}
