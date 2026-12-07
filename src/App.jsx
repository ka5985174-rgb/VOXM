import React, { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import SupportCapsules from './components/SupportCapsules';
import './SplashScreen.css';
import { ToastProvider } from './components/ToastSystem';

const Home = lazy(() => import('./pages/Home'));
const Courses = lazy(() => import('./pages/Courses'));
const CourseDetails = lazy(() => import('./pages/CourseDetails'));
const Auth = lazy(() => import('./pages/Auth'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const ParentDashboard = lazy(() => import('./pages/ParentDashboard'));
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));

function PageLoader() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg, #f5f8f5)',
        color: 'var(--text, #234b3a)',
        fontFamily: 'inherit',
        fontSize: '15px',
        fontWeight: 600
      }}
    >
      جارٍ تحميل الصفحة...
    </div>
  );
}

function AppContent() {
  const location = useLocation();

  return (
    <>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/course/:id" element={<CourseDetails />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/register" element={<Auth />} />
          <Route path="/forgot-password" element={<Auth />} />
          <Route path="/update-password" element={<Auth />} />
          <Route path="/admin/*" element={<AdminDashboard />} />
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/parent" element={<ParentDashboard />} />
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      {!location.pathname.startsWith('/admin') &&
        !['/login', '/register', '/forgot-password', '/update-password'].includes(location.pathname) &&
        <SupportCapsules />}
    </>
  );
}

function SplashScreen({ leaving }) {
  return (
    <div className={`md-splash ${leaving ? 'is-leaving' : ''}`} aria-label="VOXM">
      <div className="md-splash-center">
        <span className="md-splash-ring" />
        <span className="md-splash-ring ring-two" />
        <span className="md-splash-ring ring-three" />
        <div className="md-splash-logo-circle">
          <img src="/voxm-horizontal.svg" alt="VOXM" />
        </div>
        <div className="md-splash-name">VOXM</div>
        <div className="md-splash-tagline">LEARN · GROW · ACHIEVE</div>
      </div>
    </div>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setLeaving(true), 1700);
    const hideTimer = window.setTimeout(() => setShowSplash(false), 2250);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  return (
    <BrowserRouter>
      <ToastProvider>
      <>
<AppContent />
        {showSplash && <SplashScreen leaving={leaving} />}
      </>
      </ToastProvider>
    </BrowserRouter>
  );
}
