import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { AdminNotificationProvider } from './context/AdminNotificationContext';
import Sidebar from './components/layout/Sidebar';
import AdminNotificationWidget from './components/layout/AdminNotificationWidget';
import LoadingSpinner from './components/common/LoadingSpinner';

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
import TeacherModules from './components/teacher/TeacherModules';
import TeacherModuleQuiz from './components/teacher/TeacherModuleQuiz';
import TeacherMilestones from './components/teacher/TeacherMilestones';
import TeacherBookInterview from './components/teacher/BookInterview';
import TeacherCourses from './components/teacher/TeacherCourses';
import TeacherProfile from './components/teacher/TeacherProfile';
import TeacherAssignments from './components/teacher/TeacherAssignments';
import TeacherSchedule from './components/teacher/TeacherSchedule';
import TeacherResources from './components/teacher/TeacherResources';
import TeacherReports from './components/teacher/TeacherReports';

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
import AdminNotifications from './components/admin/AdminNotifications';

import WeeklySyllabusManagement from './components/admin/WeeklySyllabusManagement';
import AccessManagement from './components/admin/AccessManagement';

import '@fortawesome/fontawesome-free/css/all.min.css';
import { Toaster } from 'react-hot-toast';

const getTeacherModulesStorageKey = (userId) => `teacherModulesCompleted:${userId || 'unknown'}`;
const getTeacherModuleQuizPassedStorageKey = (userId) => `teacherModuleQuizPassed:${userId || 'unknown'}`;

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
  const modulesCompleted = localStorage.getItem(getTeacherModulesStorageKey(user.id)) === 'true';
  const moduleQuizPassed = localStorage.getItem(getTeacherModuleQuizPassedStorageKey(user.id)) === 'true';
  
  console.log('Teacher status:', teacherStatus); // Debug log
  console.log('Current path:', location.pathname); // Debug log
  
  // If on generic dashboard path, redirect based on status
  if (location.pathname === '/dashboard') {
    return <Navigate to="/teacher/dashboard" replace />;
  }

  if (teacherStatus === 'interview_completed' && location.pathname === '/teacher/dashboard') {
    if (!modulesCompleted) {
      return <Navigate to="/teacher/modules" replace />;
    }

    return <Navigate to={moduleQuizPassed ? '/teacher/milestones' : '/teacher/module-quiz'} replace />;
  }

  if (teacherStatus === 'interview_completed' && location.pathname === '/teacher/milestones') {
    if (!modulesCompleted) {
      return <Navigate to="/teacher/modules" replace />;
    }

    if (!moduleQuizPassed) {
      return <Navigate to="/teacher/module-quiz" replace />;
    }
  }

  if (location.pathname === '/teacher/modules' && teacherStatus !== 'interview_completed') {
    return <Navigate to="/teacher/dashboard" replace />;
  }

  if (location.pathname === '/teacher/module-quiz') {
    if (teacherStatus !== 'interview_completed') {
      return <Navigate to="/teacher/dashboard" replace />;
    }

    if (!modulesCompleted) {
      return <Navigate to="/teacher/modules" replace />;
    }

    if (moduleQuizPassed) {
      return <Navigate to="/teacher/milestones" replace />;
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
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  // Read from context state so re-renders happen without a page reload
  const teacherStatus = ctxTeacherStatus || 'pending';
  
  // Get student status from localStorage
  const studentStatus = localStorage.getItem('studentStatus') || 'pending';
  
  // Check if the user is a student with pending or pending_approval status
  const isPendingStudent = user.role === 'student' && (studentStatus === 'pending' || studentStatus === 'pending_approval');
  const isInterviewScheduledStudent = user.role === 'student' && studentStatus === 'interview_scheduled';
  
  // Check if the user is a teacher with active status
  const isActiveTeacher = user.role === 'teacher' && teacherStatus === 'active';
  const isInterviewCompletedTeacher = user.role === 'teacher' && teacherStatus === 'interview_completed';
  
  // Teachers: show sidebar for the full teacher app and the post-interview modules/milestones flow.
  if (user.role === 'teacher') {
    if (!isActiveTeacher && !isInterviewCompletedTeacher) {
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
          {user.role === 'admin' && <AdminNotificationWidget />}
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
        {user.role === 'admin' && <AdminNotificationWidget />}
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
          <Route path="/teacher/modules" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherModules />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/module-quiz" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherModuleQuiz />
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
          <Route path="/teacher/students" element={<Navigate to="/teacher/courses" replace />} />
          <Route path="/teacher/courses/create" element={<Navigate to="/teacher/courses" replace />} />
          <Route path="/teacher/courses/:id" element={<Navigate to="/teacher/courses" replace />} />
          <Route path="/teacher/courses/:id/edit" element={<Navigate to="/teacher/courses" replace />} />
          <Route path="/teacher/profile" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherProfile />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/assignments" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherAssignments />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/schedule" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherSchedule />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/resources" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherResources />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/teacher/reports" element={
            <ProtectedRoute requiredRole="teacher">
              <AuthenticatedLayout>
                <TeacherReports />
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
        <Route path="/admin/notifications" element={
          <ProtectedRoute requiredRole="admin">
            <AuthenticatedLayout>
              <AdminNotifications />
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
    const modulesCompleted = localStorage.getItem(getTeacherModulesStorageKey(user.id)) === 'true';
    const moduleQuizPassed = localStorage.getItem(getTeacherModuleQuizPassedStorageKey(user.id)) === 'true';
    
    console.log('Teacher status:', teacherStatus); // Debug log
    console.log('Current path:', location.pathname); // Debug log
    
    // If on generic dashboard path, redirect based on status
    if (location.pathname === '/dashboard') {
      if (teacherStatus === 'pending') {
        return <Navigate to="/teacher/dashboard" replace />;
      } else if (teacherStatus === 'approved' && !localStorage.getItem('hasInterview')) {
        return <Navigate to="/teacher/book-interview" replace />;
      } else if (teacherStatus === 'interview_completed') {
        if (!modulesCompleted) {
          return <Navigate to="/teacher/modules" replace />;
        }

        return <Navigate to={moduleQuizPassed ? '/teacher/milestones' : '/teacher/module-quiz'} replace />;
      } else if (teacherStatus === 'interview_scheduled' || teacherStatus === 'active') {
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

    if (teacherStatus === 'interview_completed' && location.pathname === '/teacher/milestones') {
      if (!modulesCompleted) {
        return <Navigate to="/teacher/modules" replace />;
      }

      if (!moduleQuizPassed) {
        return <Navigate to="/teacher/module-quiz" replace />;
      }
    }

    if (location.pathname === '/teacher/modules' && teacherStatus !== 'interview_completed') {
      return <Navigate to="/teacher/dashboard" replace />;
    }

    if (location.pathname === '/teacher/module-quiz') {
      if (teacherStatus !== 'interview_completed') {
        return <Navigate to="/teacher/dashboard" replace />;
      }

      if (!modulesCompleted) {
        return <Navigate to="/teacher/modules" replace />;
      }

      if (moduleQuizPassed) {
        return <Navigate to="/teacher/milestones" replace />;
      }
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
        <AdminNotificationProvider>
          {navigationReady ? <AppRoutes /> : <div className="app-loading">Loading application...</div>}
        </AdminNotificationProvider>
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