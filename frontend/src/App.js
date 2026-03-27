import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import Sidebar from './components/layout/Sidebar';
import LoadingSpinner from './components/common/LoadingSpinner';
// import api from './services/api';

// Auth Components
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import RegisterChoice from './components/auth/RegisterChoice';
import ForgotPassword from './components/auth/ForgotPassword';
import ResetPassword from './components/auth/ResetPassword';

// Student Components
import StudentDashboard from './components/student/StudentDashboard';
import BookInterview from './components/student/BookInterview';
import CompleteProfile from './components/student/CompleteProfile';
import BookSecondInterview from './components/student/BookSecondInterview';
import StudentInterviewDetails from './components/student/StudentInterviewDetails';
import StudentPayment from './components/student/StudentPayment';
import StudentProfile from './components/student/StudentProfile';

// Teacher Components
import TeacherDashboard from './components/teacher/TeacherDashboard';
import TeacherMilestones from './components/teacher/TeacherMilestones';
import TeacherBookInterview from './components/teacher/BookInterview';
import TeacherCourses from './components/teacher/TeacherCourses';
import TeacherProfile from './components/teacher/TeacherProfile';

// Admin Components
import AdminDashboard from './components/admin/AdminDashboard';
import InterviewManagement from './components/admin/InterviewManagement';
import TeacherManagement from './components/admin/TeacherManagement';
import TeacherInterviewManagement from './components/admin/TeacherInterviewManagement'; 
import MilestoneManagement from './components/admin/MilestoneManagement';
import StudentManagement from './components/admin/StudentManagement';

import ClassManagement from './components/admin/ClassManagement'; 
import CourseManagement from './components/admin/CourseManagement';

import Settings from './components/admin/Settings';

import Reports from './components/admin/Reports';

import WeeklySyllabusManagement from './components/admin/WeeklySyllabusManagement';
import AccessManagement from './components/admin/AccessManagement';

import '@fortawesome/fontawesome-free/css/all.min.css';
import { Toaster } from 'react-hot-toast';

// --- Route Guard Components ---

const ProtectedRoute = ({ children, requiredRole, allowedStatuses }) => {
  const { user, loading, teacherStatus: ctxTeacherStatus } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  if (requiredRole) {
    const userPermissions = Array.isArray(user.permissions) ? user.permissions : [];
    const hasAdminPermission = requiredRole === 'admin' && userPermissions.includes('admin.access');

    if (user.role !== requiredRole && !hasAdminPermission) {
      return <Navigate to="/dashboard" replace />;
    }
  }
  
  // Check if user status is allowed for this route
  if (allowedStatuses && user.role === 'student') {
    const studentStatus = localStorage.getItem('studentStatus') || 'pending';
    if (!allowedStatuses.includes(studentStatus)) {
      if (studentStatus === 'pending' || studentStatus === 'interview_scheduled') {
        return <Navigate to="/student/book-interview" replace />;
      }
      if (studentStatus === 'payment_pending') {
        return <Navigate to="/student/payment" replace />;
      }
      return <Navigate to="/dashboard" replace />;
    }
  }
  
  // Special handling for teacher routes
// For teachers, check status and redirect accordingly
if (user.role === 'teacher') {
  const teacherStatus = ctxTeacherStatus || 'pending';
  
  console.log('Teacher status:', teacherStatus); // Debug log
  console.log('Current path:', location.pathname); // Debug log
  
  // If on generic dashboard path, redirect based on status
  if (location.pathname === '/dashboard') {
    return <Navigate to="/teacher/dashboard" replace />;
  }
  
  // Pending teachers should stay on dashboard while waiting for admin approval.
  if (
    teacherStatus === 'pending'
    && location.pathname !== '/teacher/dashboard'
  ) {
    return <Navigate to="/teacher/dashboard" replace />;
  }

  // Only admin-approved teachers can access interview booking.
  if (location.pathname === '/teacher/book-interview' && teacherStatus !== 'approved') {
    return <Navigate to="/teacher/dashboard" replace />;
  }
  
  // If it's an approved teacher on the book interview page, set a flag
  if (teacherStatus === 'approved' && location.pathname === '/teacher/book-interview') {
    localStorage.setItem('hasInterview', 'true');
  }
  
  // If it's a scheduled or completed teacher on the book interview page, redirect to dashboard
  if ((teacherStatus === 'interview_scheduled' || teacherStatus === 'interview_completed') && location.pathname === '/teacher/book-interview') {
    return <Navigate to="/teacher/dashboard" replace />;
  }
}
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return <LoadingSpinner />;
  }
  
  if (user) {
    // Don't redirect immediately, let role-based routing handle it
    return <Navigate to="/dashboard" state={{ from: location }} replace />;
  }
  
  return children;
};

// In App.js, update the AuthenticatedLayout component

const AuthenticatedLayout = ({ children }) => {
  const { user, teacherStatus: ctxTeacherStatus } = useAuth();
  const location = useLocation();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  // Read from context state so re-renders happen without a page reload
  const teacherStatus = ctxTeacherStatus || 'pending';
  
  // Get student status from localStorage
  const studentStatus = localStorage.getItem('studentStatus') || 'pending';
  
  // Check if the user is a teacher with pending status
  const isPendingTeacher = user.role === 'teacher' && teacherStatus === 'pending';
  
  // Check if the user is a student with pending or pending_approval status
  const isPendingStudent = user.role === 'student' && (studentStatus === 'pending' || studentStatus === 'pending_approval');
  const isInterviewScheduledStudent = user.role === 'student' && studentStatus === 'interview_scheduled';
  
  // Check if the user is a teacher with approved status
  const isApprovedTeacher = user.role === 'teacher' && teacherStatus === 'approved';
  
  // Check if the user is a teacher with scheduled status
  const isScheduledTeacher = user.role === 'teacher' && teacherStatus === 'interview_scheduled';
  
  // Check if the user is a teacher with completed status
  const isCompletedTeacher = user.role === 'teacher' && teacherStatus === 'interview_completed';
  
  // Check if the user is a teacher with active status
  const isActiveTeacher = user.role === 'teacher' && teacherStatus === 'active';
  
  // Check if the current path is the teacher book interview page
  const isTeacherBookInterviewPage = location.pathname === '/teacher/book-interview';
  
  // Check if the current path is the teacher milestones page
  const isTeacherMilestonesPage = location.pathname === '/teacher/milestones';
  
  // Check if the current path is the teacher dashboard page
  const isTeacherDashboardPage = location.pathname === '/teacher/dashboard';
  
  // Teachers: only show sidebar when fully active; hide for ALL other statuses
  if (user.role === 'teacher') {
    if (!isActiveTeacher) {
      return (
        <div className="auth-layout-main auth-layout-main--centered">
          {children}
        </div>
      );
    }
    return (
      <div className="auth-layout-shell">
        <Sidebar />
        <div className="auth-layout-main auth-layout-main--with-sidebar">
          {children}
        </div>
      </div>
    );
  }

  // If it's a pending student, don't render the sidebar for any page
  if (isPendingStudent) {
    return (
      <div className="auth-layout-main auth-layout-main--centered">
        {children}
      </div>
    );
  }

  // If interview is scheduled but not approved yet, keep the no-sidebar layout
  if (isInterviewScheduledStudent) {
    return (
      <div className="auth-layout-main auth-layout-main--centered">
        {children}
      </div>
    );
  }
  
  // Default case - show sidebar
  return (
    <div className="auth-layout-shell">
      <Sidebar />
      <div className="auth-layout-main auth-layout-main--with-sidebar">
        {children}
      </div>
    </div>
  );
};

// --- Main App Routing Logic ---
function AppRoutes() {
  return (
    <Router>
      <Routes>
        <Route path="/student/book-second-interview" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['trial', 'pending_approval']}>
            <AuthenticatedLayout>
              <BookSecondInterview />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/student/payment" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['payment_pending', 'paid', 'active']}>
            <AuthenticatedLayout>
              <StudentPayment />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        {/* Public Routes */}
        <Route path="/register-choice" element={
          <PublicRoute>
            <RegisterChoice />
          </PublicRoute>
        } />
        <Route path="/login" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        } />
        <Route path="/forgot-password" element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        } />
        <Route path="/reset-password" element={
          <PublicRoute>
            <ResetPassword />
          </PublicRoute>
        } />
        
        {/* Student Routes */}
        <Route path="/student/book-interview" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['pending', 'interview_scheduled']}>
            <AuthenticatedLayout>
              <BookInterview />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/student/complete-profile" element={
          <ProtectedRoute requiredRole="student">
            <AuthenticatedLayout>
              <CompleteProfile />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/student/dashboard" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['trial', 'pending_approval', 'active', 'paid']}>
            <AuthenticatedLayout>
              <StudentDashboard />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/student/learning" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['trial', 'pending_approval', 'active', 'paid']}>
            <AuthenticatedLayout>
              <StudentDashboard />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/student/tutoring" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['trial', 'pending_approval', 'active', 'paid']}>
            <AuthenticatedLayout>
              <StudentDashboard />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/student/account" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['trial', 'pending_approval', 'payment_pending', 'active', 'paid']}>
            <AuthenticatedLayout>
              <StudentProfile />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/student/interview-details" element={
          <ProtectedRoute requiredRole="student" allowedStatuses={['trial', 'pending_approval']}>
            <AuthenticatedLayout>
              <StudentInterviewDetails />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
              
          {/* Teacher Routes */}
          <Route path="/teacher/dashboard" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherDashboard />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/book-interview" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherBookInterview />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/milestones" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherMilestones />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/courses" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherCourses />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/profile" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherProfile />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/account" element={<Navigate to="/teacher/profile" replace />} />
        
        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <AdminDashboard />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/interviews" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <InterviewManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/teachers" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <TeacherManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/teacher-interviews" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <TeacherInterviewManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/milestones" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <MilestoneManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/students" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <StudentManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/courses" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <CourseManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/classes" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <ClassManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/settings" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <Settings />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/reports" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <Reports />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/syllabi" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <WeeklySyllabusManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        <Route path="/admin/access" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <AccessManagement />
            </AuthenticatedLayout>
          </ProtectedRoute>
        } />
        
        {/* Main Dashboard Route - redirects based on role */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardSwitch />
          </ProtectedRoute>
        } />
        
        {/* Fallback Route */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

// Dashboard Switch Component - handles role-based routing
// src/App.js - Update the DashboardSwitch component

const DashboardSwitch = () => {
  const { user } = useAuth();
  const location = useLocation();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  // For students, check status and redirect accordingly
  if (user.role === 'student') {
    // Get student status from localStorage if available
    const studentStatus = localStorage.getItem('studentStatus') || 'pending';
    const profileCompleted = localStorage.getItem('profileCompleted') === 'true';
    
    // If on generic dashboard path, redirect based on status
    if (location.pathname === '/dashboard') {
      if (studentStatus === 'pending') {
        return <Navigate to="/student/book-interview" replace />;
      } else if (studentStatus === 'interview_scheduled') {
        return <Navigate to="/student/book-interview" replace />;
      } else if (studentStatus === 'payment_pending') {
        return <Navigate to="/student/payment" replace />;
      } else if (studentStatus === 'trial' || studentStatus === 'pending_approval') {
        return <Navigate to="/student/dashboard" replace />;
      } else if (studentStatus === 'active' || studentStatus === 'paid') {
        return <Navigate to="/student/dashboard" replace />;
      }
    }
    
    // If trying to access a page not allowed for their status, redirect to dashboard
    if (studentStatus === 'pending' && location.pathname !== '/student/book-interview') {
      return <Navigate to="/student/book-interview" replace />;
    }

    // Interview booked but admin hasn't approved yet — keep on the booking/awaiting page
    if (studentStatus === 'interview_scheduled' && location.pathname !== '/student/book-interview') {
      return <Navigate to="/student/book-interview" replace />;
    }

    if (studentStatus === 'payment_pending' && location.pathname !== '/student/payment') {
      return <Navigate to="/student/payment" replace />;
    }
    
    if (studentStatus === 'trial' || studentStatus === 'pending_approval') {
      if (location.pathname === '/student/complete-profile' && profileCompleted) {
        return <Navigate to="/student/dashboard" replace />;
      }
      
      if (location.pathname === '/student/learning' || 
          location.pathname === '/student/tutoring' || 
          location.pathname === '/student/account') {
        return <Navigate to="/student/dashboard" replace />;
      }
    }
  }
  
  // For teachers, check status and redirect accordingly
  if (user.role === 'teacher') {
    // Get teacher status from localStorage
    const teacherStatus = localStorage.getItem('teacherStatus') || 'pending';
    
    console.log('Teacher status:', teacherStatus); // Debug log
    console.log('Current path:', location.pathname); // Debug log
    
    // If on generic dashboard path, redirect based on status
    if (location.pathname === '/dashboard') {
      if (teacherStatus === 'pending') {
        return <Navigate to="/teacher/dashboard" replace />;
      } else if (teacherStatus === 'approved' && !localStorage.getItem('hasInterview')) {
        return <Navigate to="/teacher/book-interview" replace />;
      } else if (teacherStatus === 'interview_scheduled' || teacherStatus === 'interview_completed' || teacherStatus === 'active') {
        return <Navigate to="/teacher/dashboard" replace />;
      }
    }
    
    // Pending teachers should stay on dashboard while waiting for admin approval.
    if (
      teacherStatus === 'pending'
      && location.pathname !== '/teacher/dashboard'
    ) {
      return <Navigate to="/teacher/dashboard" replace />;
    }

    // Only admin-approved teachers can access interview booking.
    if (location.pathname === '/teacher/book-interview' && teacherStatus !== 'approved') {
      return <Navigate to="/teacher/dashboard" replace />;
    }
    
    // If it's an approved teacher on the book interview page, set a flag
    if (teacherStatus === 'approved' && location.pathname === '/teacher/book-interview') {
      localStorage.setItem('hasInterview', 'true');
    }
    
    // If it's a scheduled or completed teacher on the book interview page, redirect to dashboard
    if ((teacherStatus === 'interview_scheduled' || teacherStatus === 'interview_completed') && location.pathname === '/teacher/book-interview') {
      return <Navigate to="/teacher/dashboard" replace />;
    }
  }
  
  switch (user.role) {
    case 'teacher':
      return <Navigate to="/teacher/dashboard" replace />;
    case 'admin':
      return <Navigate to="/admin/dashboard" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

// --- Root App Component with Navigation State Management ---

function App() {
  const [navigationReady, setNavigationReady] = useState(false);

  useEffect(() => {
    // Set navigation ready after a short delay
    const timer = setTimeout(() => {
      setNavigationReady(true);
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <SiteSettingsProvider>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              fontFamily: "'Inter', -apple-system, sans-serif",
              fontWeight: 600,
              fontSize: '0.875rem',
              borderRadius: '12px',
              padding: '12px 16px',
              boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
            },
            success: {
              style: { background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' },
              iconTheme: { primary: '#22c55e', secondary: '#f0fdf4' },
            },
            error: {
              style: { background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' },
              iconTheme: { primary: '#ef4444', secondary: '#fef2f2' },
            },
          }}
        />
        {navigationReady ? <AppRoutes /> : <div className="app-loading">Loading application...</div>}
      </AuthProvider>
    </SiteSettingsProvider>
  );
}

export default App;

// Add some basic CSS for the loading state
const styles = `
  .app-loading {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    background-color: #f5f5f5;
    color: white;
    font-size: 18px;
  }
`;

// Inject the styles into the document head
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style');
  styleElement.textContent = styles;
  document.head.appendChild(styleElement);
}