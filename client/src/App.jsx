import { Link, matchPath, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import NotificationBell from './components/NotificationBell.jsx';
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
import Settings from './pages/Settings.jsx';
import NotificationSettings from './pages/NotificationSettings.jsx';
import TermsGate from './components/TermsGate.jsx';

function AppRoutes({ theme, setTheme }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const home = user?.role === 'teacher' ? '/teacher' : '/student';

  if (!user) {
    const query = location.pathname === '/student' ? location.search : '';
    return location.pathname === '/login' ? <TermsGate><Login /></TermsGate> : <Navigate to={`/login${query}`} replace />;
  }
  const teacherClass = user.role === 'teacher' && ['/teacher/classes/:id', '/teacher/sessions/:id']
    .some((path) => matchPath(path, location.pathname));
  const studentCheckin = user.role === 'student' && location.pathname === '/student/checkin';
  const studentClass = user.role === 'student' && ['/student/classes/:id', '/student/classes/:id/grades']
    .some((path) => matchPath(path, location.pathname));
  if (location.pathname !== home && !teacherClass && !studentCheckin && !studentClass
      && !['/settings', '/settings/notifications'].includes(location.pathname) && !matchPath('/assignments/:id', location.pathname)) {
    const query = home === '/student' && location.pathname === '/login' ? location.search : '';
    return <Navigate to={`${home}${query}`} replace />;
  }
  return (
    <>
      <header className="border-b bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link className="inline-flex min-h-11 items-center font-semibold text-primary" to={home}>Điểm danh ICTU</Link>
          <div className="flex min-w-0 items-center gap-2">
          <NotificationBell key={user.id} teacher={user.role === 'teacher'} />
          <details key={location.pathname} className="relative min-w-0">
            <summary className="flex min-h-11 max-w-[48vw] cursor-pointer items-center gap-2 rounded-button px-2" aria-label="Menu tài khoản">
              <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-white">
                {(user.fullName || user.email || 'ICTU').trim().slice(0, 1).toUpperCase()}
              </span>
              <span className="truncate text-sm">{user.fullName || user.email}</span>
              <span aria-hidden="true">▾</span>
            </summary>
            <nav className="absolute right-0 z-30 mt-2 grid w-56 gap-2 rounded-card border bg-surface p-3 shadow">
              <Link className="inline-flex min-h-11 items-center text-primary" to={home}>Danh sách lớp</Link>
              <Link className="inline-flex min-h-11 items-center text-primary" to="/settings">Cài đặt</Link>
              <Link className="inline-flex min-h-11 items-center text-primary" to="/settings/notifications">Quản lý thông báo</Link>
              <Button onClick={logout}>Đăng xuất</Button>
            </nav>
          </details>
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
          <Route path="/settings" element={<Settings theme={theme} setTheme={setTheme} />} />
          <Route path="/settings/notifications" element={<NotificationSettings />} />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('ictu.theme');
    return ['light', 'dark', 'system'].includes(saved) ? saved : 'system';
  });
  useEffect(() => {
    localStorage.setItem('ictu.theme', theme);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && media.matches));
    apply();
    if (theme !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
  return <AuthProvider><AppRoutes theme={theme} setTheme={setTheme} /></AuthProvider>;
}
