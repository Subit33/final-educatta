import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherDashboard.css';

const getTeacherModulesStorageKey = (userId) => `teacherModulesCompleted:${userId || 'unknown'}`;
const getTeacherModuleQuizPassedStorageKey = (userId) => `teacherModuleQuizPassed:${userId || 'unknown'}`;

const TeacherDashboard = () => {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();
  const { logout, updateTeacherStatus, user } = useAuth();

  // Define all handlers at the top to avoid "used before defined" warnings
  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
      // Even if logout fails, force redirect to login
      navigate('/login', { replace: true });
    } finally {
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const renderLogoutModal = () => (
    showLogoutModal ? (
      <div className="logout-modal" onClick={cancelLogout}>
        <div className="logout-modal-content" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="logout-modal-close" onClick={cancelLogout} aria-label="Close logout modal">
            ×
          </button>
          <div className="logout-modal-icon-shell">
            <span className="logout-modal-icon">↗</span>
          </div>
          <div className="logout-modal-badge">Teacher Portal</div>
          <h3>Ready to sign out?</h3>
          <p>We will keep your modules, quiz, milestones, interview progress, and account updates exactly where you left them.</p>
          <div className="logout-modal-note">
            <strong>Your progress is safe</strong>
            <span>You can come back later and continue without losing your place.</span>
          </div>
          <div className="logout-modal-actions">
            <button className="cancel-logout" onClick={cancelLogout}>Stay here</button>
            <button className="confirm-logout" onClick={confirmLogout}>Logout</button>
          </div>
        </div>
      </div>
    ) : null
  );

  const handleBookInterview = () => {
    navigate('/teacher/book-interview');
  };

  const handleModules = () => {
    navigate('/teacher/modules');
  };

  useEffect(() => {
    if (!teacher) return;

    if (teacher.interview_completed && teacher.application_status !== 'active') {
      const modulesCompleted = localStorage.getItem(getTeacherModulesStorageKey(user?.id)) === 'true';
      const moduleQuizPassed = localStorage.getItem(getTeacherModuleQuizPassedStorageKey(user?.id)) === 'true';

      if (!modulesCompleted) {
        navigate('/teacher/modules', { replace: true });
      } else {
        navigate(moduleQuizPassed ? '/teacher/milestones' : '/teacher/module-quiz', { replace: true });
      }
    }
  }, [teacher, navigate, user]);

  const fetchTeacherData = useCallback(async () => {
    try {
      const response = await api.get('/teachers/me');
      setTeacher(response.data);
      
      // Update context + localStorage so sidebar re-renders without a page reload
      const teacherStatus = response.data.application_status || 'pending';
      updateTeacherStatus(teacherStatus);
      localStorage.setItem(
        getTeacherModuleQuizPassedStorageKey(user?.id),
        response.data.module_quiz_passed ? 'true' : 'false'
      );
      
      // Add debug logging
      console.log('Teacher data:', response.data);
      console.log('Application status:', teacherStatus);
      console.log('Interview completed:', response.data.interview_completed);
      console.log('Milestones completed:', response.data.milestones_completed);
    } catch (error) {
      console.error('Error fetching teacher data:', error);
      setError('Failed to load teacher data');
    } finally {
      setLoading(false);
    }
  }, [updateTeacherStatus, user?.id]);

  useEffect(() => {
    fetchTeacherData();
  }, [fetchTeacherData]);

  // Add a loading state check at the beginning of the component
  if (loading) {
    return <LoadingSpinner />;
  }

  // Add an error state check
  if (error) {
    return (
      <div className="teacher-dashboard">
        <div className="dashboard-header">
          <h1>Teacher Dashboard</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card error">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={fetchTeacherData}>Try Again</button>
        </div>
      </div>
    );
  }

  // Get the application status, default to 'pending' if it's undefined
  const applicationStatus = teacher?.application_status || 'pending';

  // Get the interview scheduled status, default to false if it's undefined
  const interviewScheduled = teacher?.interview_scheduled || false;

  // Get the interview completed status, default to false if it's undefined
  const interviewCompleted = teacher?.interview_completed || false;

  // Pending teachers must wait for admin approval before booking an interview.
  if (applicationStatus === 'pending' && !interviewScheduled) {
    return (
      <div className="teacher-dashboard pending-status">
        <div className="dashboard-header">
          <h1>Application Under Review</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card pending-card">
          <span className="status-eyebrow">Pending approval</span>
          <h2>Your Registration Is Being Reviewed</h2>
          <p className="status-lead">Thanks for registering with Educatta. Once an admin approves your application, interview booking will unlock automatically.</p>
          
          <div className="interview-tips pending-tips">
            <h3>While You Wait</h3>
            <ul>
              <li>Keep your profile details and teaching subjects up to date</li>
              <li>Prepare examples of your tutoring and mentoring experience</li>
              <li>Think through your preferred availability and weekly hours</li>
              <li>Watch your email for the approval update</li>
            </ul>
          </div>
        </div>

        {renderLogoutModal()}
      </div>
    );
  }

  // Show interview booking page for approved teachers
  if (applicationStatus === 'approved' && !interviewScheduled) {
    return (
      <div className="teacher-dashboard approved-status">
        <div className="dashboard-header">
          <h1>Schedule Your In-Person Interview</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card approved-card">
          <h2>Congratulations! Your Application Has Been Approved</h2>
          <p>The next step is to schedule an in-person interview with our team.</p>
          <button onClick={handleBookInterview} className="primary-button">
            Book In-Person Interview
          </button>
          
          <div className="interview-tips">
            <h3>In-Person Interview Tips</h3>
            <ul>
              <li>Research our organization and values</li>
              <li>Prepare examples of your teaching experience</li>
              <li>Be ready to discuss your teaching philosophy</li>
              <li>Have questions prepared about the role</li>
              <li>Dress professionally for the in-person interview</li>
            </ul>
          </div>
        </div>

        {renderLogoutModal()}
      </div>
    );
  }

  // Show interview scheduled page for teachers with scheduled interviews
  if (interviewScheduled && !interviewCompleted) {
    return (
      <div className="teacher-dashboard">
        <div className="dashboard-header">
          <h1>In-Person Interview Scheduled</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card">
          <h2>Your In-Person Interview is Scheduled</h2>
          <p>Date: {teacher.interview_time ? new Date(teacher.interview_time).toLocaleDateString() : 'N/A'}</p>
          <p>Time: {teacher.interview_time ? new Date(teacher.interview_time).toLocaleTimeString() : 'N/A'}</p>
          <p>You will receive a calendar invitation with the in-person interview details and location.</p>
          
          <div className="interview-tips">
            <h3>In-Person Interview Tips</h3>
            <ul>
              <li>Research our organization and values</li>
              <li>Prepare examples of your teaching experience</li>
              <li>Be ready to discuss your teaching philosophy</li>
              <li>Have questions prepared about the role</li>
              <li>Dress professionally for the in-person interview</li>
            </ul>
          </div>
        </div>

        {renderLogoutModal()}
      </div>
    );
  }

  // Show modules page for interview completed teachers before milestones
  if (interviewCompleted && applicationStatus !== 'active') {
    return (
      <div className="teacher-dashboard">
        <div className="dashboard-header">
          <h1>Start Your Modules</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card">
          <h2>Congratulations! Your Interview Was Successful</h2>
          <p>The next step is to work through your teacher modules and pass the module quiz with at least 85% before milestones unlock.</p>

        <button onClick={handleModules} className="primary-button">
          Start Modules
        </button>
        
        <div className="interview-tips">
          <h3>What The Modules Cover</h3>
          <ul>
            <li>Getting started with Educatta expectations and standards</li>
            <li>Teaching the Educatta way across different lesson types</li>
            <li>Official documents and profile preparation</li>
            <li>A final handoff into milestones after the reading flow</li>
          </ul>
        </div>
      </div>

      {renderLogoutModal()}
    </div>
  );
}

// Show full dashboard for active teachers only
if (applicationStatus === 'active') {
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  const insightCards = [
    {
      title: 'Today',
      value: todayLabel,
      tone: 'tone-info'
    },
    {
      title: 'Teaching Window',
      value: 'Set your class priorities early',
      tone: 'tone-neutral'
    },
    {
      title: 'Focus',
      value: 'Clarity, pace, feedback',
      tone: 'tone-success'
    }
  ];

  return (
    <div className="teacher-dashboard">
      <div className="dashboard-atmosphere" aria-hidden="true">
        <span className="dashboard-orb dashboard-orb-one" />
        <span className="dashboard-orb dashboard-orb-two" />
      </div>

      <div className="dashboard-header">
        <div className="dashboard-header-copy">
          <span className="dashboard-eyebrow">Teacher Workspace</span>
          <h1>Welcome back, {teacher?.first_name}!</h1>
          <p>
            Your dashboard highlights your teaching-day overview.
            Use the sidebar for navigation and keep this page as your control center.
          </p>
        </div>
        <button className="logout-button" onClick={handleLogoutClick}>
          <span className="logout-icon">🚪</span>
          Logout
        </button>
      </div>

      <div className="dashboard-overview-grid">
        {insightCards.map((card) => (
          <article key={card.title} className={`overview-card ${card.tone}`}>
            <span>{card.title}</span>
            <strong>{card.value}</strong>
          </article>
        ))}
      </div>

      <section className="dashboard-focus-board">
        <article className="dashboard-focus-card dashboard-focus-main">
          <span className="dashboard-focus-label">Teaching Focus</span>
          <h2>Plan a strong session flow</h2>
          <p>
            Review today's classes, confirm assignment expectations, and align resources
            before each lesson block.
          </p>
        </article>

        <article className="dashboard-focus-card">
          <span className="dashboard-focus-label">Classroom Rhythm</span>
          <h3>Prep {'->'} Teach {'->'} Reflect</h3>
          <p>
            Keep your week predictable by preparing materials in advance and capturing
            quick notes after every class.
          </p>
        </article>

        <article className="dashboard-focus-card">
          <span className="dashboard-focus-label">Teacher Note</span>
          <h3>Consistency builds results</h3>
          <p>
            Small, consistent weekly improvements in planning and feedback create better
            outcomes for students over the term.
          </p>
        </article>
      </section>

      <section className="dashboard-creative-strip">
        <article>
          <span>Teaching Flow</span>
          <strong>Plan {'->'} Deliver {'->'} Review</strong>
        </article>
        <article>
          <span>Classroom Pulse</span>
          <strong>Keep lessons structured</strong>
        </article>
        <article>
          <span>Weekly Mindset</span>
          <strong>Prepare early, finish calm</strong>
        </article>
      </section>

      <div className="dashboard-footnote">
        Sidebar keeps all actions and pages. Dashboard now stays focused on your overall teaching pulse.
      </div>

      {renderLogoutModal()}
    </div>
  );
}

// Handle rejected status
if (applicationStatus === 'rejected') {
  return (
    <div className="teacher-dashboard">
      <div className="dashboard-header">
        <h1>Application Status</h1>
        <button className="logout-button" onClick={handleLogoutClick}>
          <span className="logout-icon">🚪</span>
          Logout
        </button>
      </div>
      
      <div className="status-card rejected">
        <h2>Application Not Approved</h2>
        <p>We're sorry, but your application was not approved at this time.</p>
        <p>Thank you for your interest in joining our team.</p>
      </div>

      {renderLogoutModal()}
    </div>
  );
}

// Default case for any other status
return (
  <div className="teacher-dashboard">
    <div className="dashboard-header">
      <h1>Teacher Dashboard</h1>
      <button className="logout-button" onClick={handleLogoutClick}>
        <span className="logout-icon">🚪</span>
        Logout
      </button>
    </div>
    
    <div className="status-card">
      <h2>Account Status</h2>
      <p>Your account status: {applicationStatus}</p>
      <p>If you believe this is an error, please contact support.</p>
    </div>

    {renderLogoutModal()}
    </div>
  );
};

export default TeacherDashboard;