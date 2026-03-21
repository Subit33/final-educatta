import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/StudentDashboard.css';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState('home');
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [trialDaysLeft, setTrialDaysLeft] = useState(0);
  const [trialHoursLeft, setTrialHoursLeft] = useState(0);
  const [trialMinutesLeft, setTrialMinutesLeft] = useState(0);
  const [trialSecondsLeft, setTrialSecondsLeft] = useState(0);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const [paymentOfferings, setPaymentOfferings] = useState([]);
  const [upcomingClasses, setUpcomingClasses] = useState([]);
  const [recentAssignments, setRecentAssignments] = useState([]);
  const [grades, setGrades] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (student && student.sign_up_status) {
      localStorage.setItem('studentStatus', student.sign_up_status);
      localStorage.setItem('profileCompleted', student.profile_completed ? 'true' : 'false');

      if (student.sign_up_status === 'payment_pending' && location.pathname !== '/student/account') {
        navigate('/student/payment');
      }
    }
  }, [location.pathname, navigate, student]);

  useEffect(() => {
    const handleStorageChange = (e) => {
      // If user logs out, clear the stored status
      if (e.key === 'logout') {
        localStorage.removeItem('studentStatus');
        localStorage.removeItem('profileCompleted');
        localStorage.removeItem('hasScheduledSecondInterview');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const updateTrialTimer = useCallback((trialEndDate) => {
    const now = new Date();
    const end = new Date(trialEndDate);
    const diff = end - now;

    if (diff > 0) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTrialDaysLeft(days);
      setTrialHoursLeft(hours);
      setTrialMinutesLeft(minutes);
      setTrialSecondsLeft(seconds);
    } else {
      setTrialDaysLeft(0);
      setTrialHoursLeft(0);
      setTrialMinutesLeft(0);
      setTrialSecondsLeft(0);
    }
  }, []);

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const response = await api.get('/students/me');
        const studentData = response.data;
        
        setStudent(studentData);
        
        // Check if trial has expired and update status locally if so
        if (studentData.sign_up_status === 'trial' && studentData.trial_end_date) {
          const trialEndDate = new Date(studentData.trial_end_date);
          const today = new Date();
          if (today > trialEndDate) {
            setStudent(prev => ({ ...prev, sign_up_status: 'trial_expired' }));
          } else {
            // Set trial timer only if trial is active
            updateTrialTimer(studentData.trial_end_date);
          }
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching student data:', error);
        setError(error.message);
        navigate('/login');
      }
    };

    fetchStudentData();

  }, [navigate, updateTrialTimer]);

  useEffect(() => {
    const fetchPaymentInsights = async () => {
      try {
        const [statusResponse, optionsResponse] = await Promise.all([
          api.get('/students/payment/status'),
          api.get('/students/payment/options')
        ]);

        setPaymentStatus(statusResponse.data || null);
        setPaymentOfferings(Array.isArray(optionsResponse.data?.offerings) ? optionsResponse.data.offerings : []);
      } catch (paymentError) {
        // Payment data is optional on this page; fallback widgets still render from profile data.
        console.error('Error fetching payment insights:', paymentError);
      }
    };

    fetchPaymentInsights();
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      const [classesResult, assignmentsResult, gradesResult, notificationsResult] = await Promise.allSettled([
        api.get('/students/upcoming-classes'),
        api.get('/students/recent-assignments'),
        api.get('/students/grades'),
        api.get('/students/notifications')
      ]);

      setUpcomingClasses(classesResult.status === 'fulfilled' && Array.isArray(classesResult.value?.data) ? classesResult.value.data : []);
      setRecentAssignments(assignmentsResult.status === 'fulfilled' && Array.isArray(assignmentsResult.value?.data) ? assignmentsResult.value.data : []);
      setGrades(gradesResult.status === 'fulfilled' && Array.isArray(gradesResult.value?.data) ? gradesResult.value.data : []);
      setNotifications(notificationsResult.status === 'fulfilled' && Array.isArray(notificationsResult.value?.data) ? notificationsResult.value.data : []);
    };

    fetchDashboardData();
  }, []);

  useEffect(() => {
    const path = location.pathname;

    if (path === '/student/learning') {
      setActiveSection('learning');
      return;
    }

    if (path === '/student/tutoring') {
      setActiveSection('tutoring');
      return;
    }

    if (path === '/student/account') {
      setActiveSection('account');
      return;
    }

    // Backward compatibility with hash-based navigation.
    const hash = window.location.hash.substring(1);
    if (hash) {
      setActiveSection(hash);
      return;
    }

    setActiveSection('home');
  }, [location.pathname]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (student && student.sign_up_status === 'trial' && student.trial_end_date) {
        updateTrialTimer(student.trial_end_date);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [student, updateTrialTimer]);

  const formatTimeUnit = (value, unit) => {
    return value.toString().padStart(2, '0') + unit;
  };

const renderActionBanner = () => {
  if (!student) return null;

  const { 
    sign_up_status, 
    profile_completed, 
    second_interview_completed,
    has_scheduled_second_interview,
    interview_time,
    is_second_interview
  } = student;

  // Case 1: Student has a scheduled second interview
  if (has_scheduled_second_interview && interview_time && is_second_interview) {
    return (
      <div className="trial-banner info">
        <div className="trial-info">
          <span className="trial-text">Second Interview Scheduled</span>
          <span className="trial-countdown">
            Date: {new Date(interview_time).toLocaleDateString()} at {new Date(interview_time).toLocaleTimeString()}
          </span>
        </div>
        <div className="trial-actions">
          <button 
            className="info-button" 
            onClick={() => navigate('/student/interview-details')}
          >
            View Interview Details
          </button>
        </div>
      </div>
    );
  }

  // Case 2: Student is in trial period
  if (sign_up_status === 'trial') {
    return (
      <div className={`trial-banner ${trialDaysLeft <= 2 ? 'warning' : ''}`}>
        <div className="trial-info">
          <span className="trial-text">Your trial period</span>
          <div className="trial-timer">
            {trialDaysLeft > 0 && (
              <React.Fragment>
                <span className="time-value">{formatTimeUnit(trialDaysLeft, 'd')}</span>
                <span className="time-label">Days</span>
              </React.Fragment>
            )}
            {trialHoursLeft > 0 && (
              <React.Fragment>
                <span className="time-value">{formatTimeUnit(trialHoursLeft, 'h')}</span>
                <span className="time-label">Hours</span>
              </React.Fragment>
            )}
            {trialMinutesLeft > 0 && (
              <React.Fragment>
                <span className="time-value">{formatTimeUnit(trialMinutesLeft, 'm')}</span>
                <span className="time-label">Min</span>
              </React.Fragment>
            )}
            <React.Fragment>
              <span className="time-value">{formatTimeUnit(trialSecondsLeft, 's')}</span>
              <span className="time-label">Sec</span>
            </React.Fragment>
          </div>
        </div>
        <div className="trial-actions">
          {/* Show correct button based on profile completion and second interview status */}
          {profile_completed && !has_scheduled_second_interview && !second_interview_completed ? (
            <button className="upgrade-button" onClick={() => navigate('/student/book-second-interview')}>
              Book Second Interview
            </button>
          ) : !profile_completed ? (
            <button className="upgrade-button" onClick={() => navigate('/student/complete-profile')}>
              Complete Profile
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  // Case 3: Student has completed profile and is waiting for approval
  if (sign_up_status === 'pending_approval') {
    return (
      <div className="trial-banner pending-review-banner">
        <div className="trial-info">
          <span className="trial-status-pill">Profile submitted</span>
          <span className="trial-text">Waiting for final approval</span>
          <span className="trial-countdown">
            Your profile is complete. Our team is reviewing your details and will update your account soon.
          </span>
        </div>
        <div className="trial-actions">
          {has_scheduled_second_interview ? (
            <button 
              className="info-button" 
              onClick={() => navigate('/student/interview-details')}
            >
              View Interview Details
            </button>
          ) : !second_interview_completed && (
            <button className="upgrade-button" onClick={() => navigate('/student/book-second-interview')}>
              Book Second Interview
            </button>
          )}
        </div>
      </div>
    );
  }

  // Case 4: Trial has expired
  if (sign_up_status === 'trial_expired') {
    return (
      <div className="trial-banner warning">
        <div className="trial-info">
          <span className="trial-text">Your trial has expired</span>
          <span className="trial-countdown">
            {profile_completed ? 'Book your final interview to reactivate your account' : 'Please complete your profile to continue'}
          </span>
        </div>
        <div className="trial-actions">
          {/* Show correct button based on profile completion and second interview status */}
          {profile_completed && !has_scheduled_second_interview && !second_interview_completed ? (
            <button className="upgrade-button" onClick={() => navigate('/student/book-second-interview')}>
              Book Second Interview
            </button>
          ) : (
            <button className="upgrade-button" onClick={() => navigate('/student/complete-profile')}>
              Complete Profile
            </button>
          )}
        </div>
      </div>
    );
  }
  
  if (sign_up_status === 'payment_pending') {
    return (
      <div className="trial-banner pending-review-banner">
        <div className="trial-info">
          <span className="trial-status-pill">Payment required</span>
          <span className="trial-text">Review your details before you pay</span>
          <span className="trial-countdown">
            Your profile is saved. You can update any detail from your account page, then return to Stripe checkout when ready.
          </span>
        </div>
        <div className="trial-actions">
          <button className="upgrade-button" onClick={() => navigate('/student/payment')}>
            Continue to payment
          </button>
        </div>
      </div>
    );
  }

  // Case 5: Student is fully active. No banner needed.
  if (sign_up_status === 'active' || sign_up_status === 'paid') {
    return null;
  }

  // Fallback for any other status (e.g., 'pending', 'interview_scheduled')
  // These states are handled by routing, so no banner is needed.
  return null;
};

  const actionBanner = renderActionBanner();
  const displayName = [student?.first_name, student?.last_name].filter(Boolean).join(' ') || user?.name || user?.email || 'Student';
  const displayInitials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'ST';
  const formatDetail = (value) => {
    if (Array.isArray(value)) {
      return value.length ? value.join(', ') : 'Not provided';
    }

    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }

    if (value === null || value === undefined) {
      return 'Not provided';
    }

    const normalizedValue = String(value).trim();
    return normalizedValue || 'Not provided';
  };
  const formatStatus = (value) => (value ? value.split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ') : 'Unknown');

  const profileChecks = useMemo(() => {
    const checks = [
      { label: 'Basic profile', done: Boolean(student?.first_name && student?.last_name && (student?.email || user?.email)) },
      { label: 'Academic details', done: Boolean(student?.academic_average && student?.subjects && student?.availability_days) },
      { label: 'Parent / guardian', done: Boolean(student?.parent_name && student?.parent_phone && student?.parent_email) },
      { label: 'Address and languages', done: Boolean(student?.home_address && student?.languages_spoken) },
      { label: 'Profile submitted', done: Boolean(student?.profile_completed) },
      { label: 'Enrollment paid', done: ['paid', 'active'].includes(student?.sign_up_status) }
    ];

    const completed = checks.filter((item) => item.done).length;
    const total = checks.length;

    return {
      checks,
      completed,
      total,
      percent: Math.round((completed / total) * 100)
    };
  }, [student, user?.email]);

  const nextActions = useMemo(() => {
    const actions = [];

    if (!student) {
      return actions;
    }

    if (!student.profile_completed) {
      actions.push({
        title: 'Complete your profile',
        detail: 'Finish all required fields to move forward.',
        cta: 'Complete profile',
        onClick: () => navigate('/student/complete-profile')
      });
    }

    if (student.sign_up_status === 'pending') {
      actions.push({
        title: 'Book first interview',
        detail: 'Choose your first interview slot to start onboarding.',
        cta: 'Book interview',
        onClick: () => navigate('/student/book-interview')
      });
    }

    if ((student.sign_up_status === 'trial' || student.sign_up_status === 'pending_approval' || student.sign_up_status === 'trial_expired') && !student.has_scheduled_second_interview && !student.second_interview_completed) {
      actions.push({
        title: 'Schedule second interview',
        detail: 'Second interview is required before final approval.',
        cta: 'Book second interview',
        onClick: () => navigate('/student/book-second-interview')
      });
    }

    if (student.sign_up_status === 'payment_pending') {
      actions.push({
        title: 'Complete enrollment payment',
        detail: 'You are one step away from full learning access.',
        cta: 'Go to payment',
        onClick: () => navigate('/student/payment')
      });
    }

    if (['active', 'paid'].includes(student.sign_up_status)) {
      actions.push({
        title: 'Open learning workspace',
        detail: 'Continue your classes, tasks, and progress tracking.',
        cta: 'Go to learning',
        onClick: () => navigate('/student/learning')
      });
      actions.push({
        title: 'Review performance',
        detail: 'Check your tutoring insights and progress trends.',
        cta: 'View progress',
        onClick: () => navigate('/student/tutoring')
      });
    }

    return actions;
  }, [navigate, student]);

  const upcomingMilestones = useMemo(() => {
    if (!student) {
      return [];
    }

    const milestones = [
      {
        key: 'profile',
        title: 'Profile completion',
        status: student.profile_completed ? 'Done' : 'Pending',
        description: student.profile_completed ? 'Profile data submitted successfully.' : 'Required for interview review and onboarding.'
      },
      {
        key: 'interviews',
        title: 'Interview stage',
        status: student.has_scheduled_second_interview || student.second_interview_completed ? 'In progress' : 'Pending',
        description: student.has_scheduled_second_interview
          ? 'Second interview is already scheduled.'
          : student.second_interview_completed
            ? 'Interview rounds are completed.'
            : 'Book or complete your next interview round.'
      },
      {
        key: 'approval',
        title: 'Admin approval',
        status: ['payment_pending', 'paid', 'active'].includes(student.sign_up_status) ? 'Done' : 'Pending',
        description: ['payment_pending', 'paid', 'active'].includes(student.sign_up_status)
          ? 'Your profile has passed approval.'
          : 'Approval unlocks the enrollment payment step.'
      },
      {
        key: 'payment',
        title: 'Enrollment payment',
        status: ['paid', 'active'].includes(student.sign_up_status) ? 'Done' : student.sign_up_status === 'payment_pending' ? 'Action required' : 'Locked',
        description: ['paid', 'active'].includes(student.sign_up_status)
          ? 'Payment confirmed and account unlocked.'
          : student.sign_up_status === 'payment_pending'
            ? 'Choose a course and pay to unlock full access.'
            : 'Available after interview approval.'
      }
    ];

    return milestones;
  }, [student]);

  const activeOfferingsCount = useMemo(
    () => paymentOfferings.filter((offering) => !offering.already_paid && !offering.already_enrolled).length,
    [paymentOfferings]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((item) => !item.is_read).length,
    [notifications]
  );

  const recentAssignmentCompletionRate = useMemo(() => {
    if (!recentAssignments.length) {
      return 0;
    }

    const completedCount = recentAssignments.filter((assignment) => assignment.status && assignment.status !== 'not_submitted').length;
    return Math.round((completedCount / recentAssignments.length) * 100);
  }, [recentAssignments]);

  const averageCourseGrade = useMemo(() => {
    if (!grades.length) {
      return null;
    }

    const numericValues = grades
      .map((grade) => Number.parseFloat(grade.grade))
      .filter((value) => Number.isFinite(value));

    if (!numericValues.length) {
      return null;
    }

    const total = numericValues.reduce((sum, value) => sum + value, 0);
    return (total / numericValues.length).toFixed(1);
  }, [grades]);

  const formatDateTime = (value) => {
    if (!value) {
      return 'Date pending';
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return 'Date pending';
    }

    return parsed.toLocaleString();
  };

  const formatDateOnly = (value) => {
    if (!value) {
      return 'No due date';
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return 'No due date';
    }

    return parsed.toLocaleDateString();
  };


  const renderHomeSection = () => (
    <React.Fragment>
      <div className="dashboard-section">
        <h2 className="section-title">Home</h2>
        
        <div className="dashboard-cards">
          <div className="card card-full">
            <div className="card-header">
              <h3>Action Center</h3>
              <span className="card-time">Status: {formatStatus(student?.sign_up_status)}</span>
            </div>
            <div className="card-content">
              <div className="functional-list">
                {nextActions.length ? nextActions.map((action) => (
                  <div className="functional-item" key={action.title}>
                    <div>
                      <h4>{action.title}</h4>
                      <p>{action.detail}</p>
                    </div>
                    <button className="card-button" onClick={action.onClick}>{action.cta}</button>
                  </div>
                )) : (
                  <div className="functional-item">
                    <div>
                      <h4>No pending actions</h4>
                      <p>You are up to date. Continue tracking progress and learning.</p>
                    </div>
                    <button className="card-button" onClick={() => navigate('/student/learning')}>Open learning</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Profile Completeness</h3>
              <span className="card-time">{profileChecks.percent}% ready</span>
            </div>
            <div className="card-content">
              <div className="progress-bar large">
                <div className="progress-fill" style={{ width: `${profileChecks.percent}%` }}></div>
              </div>
              <div className="checklist-grid">
                {profileChecks.checks.map((item) => (
                  <div className="checklist-item" key={item.label}>
                    <span className={`check-dot ${item.done ? 'done' : ''}`}>{item.done ? '✓' : '•'}</span>
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Enrollment Snapshot</h3>
            </div>
            <div className="card-content">
              <div className="metric-grid">
                <div className="metric-item">
                  <span className="metric-label">Available courses</span>
                  <strong className="metric-value">{activeOfferingsCount}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Latest payment</span>
                  <strong className="metric-value">{formatStatus(paymentStatus?.latest_payment?.status || 'not_started')}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Upcoming classes</span>
                  <strong className="metric-value">{upcomingClasses.length}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Unread alerts</span>
                  <strong className="metric-value">{unreadNotificationsCount}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Upcoming Classes</h3>
            </div>
            <div className="card-content">
              {upcomingClasses.length ? (
                <div className="data-list">
                  {upcomingClasses.slice(0, 4).map((course) => (
                    <div className="data-item" key={course.id}>
                      <div>
                        <h4>{course.course_title} ({course.course_code})</h4>
                        <p>{course.teacher_name || 'Teacher will be assigned'}</p>
                      </div>
                      <span className="data-meta">{formatDateTime(course.start_time)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-text">No active class sessions yet. Once enrollment is active, classes appear here automatically.</p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Recent Assignments</h3>
              <span className="card-time">{recentAssignmentCompletionRate}% completed</span>
            </div>
            <div className="card-content">
              {recentAssignments.length ? (
                <div className="data-list">
                  {recentAssignments.slice(0, 4).map((assignment) => (
                    <div className="data-item" key={assignment.id}>
                      <div>
                        <h4>{assignment.title}</h4>
                        <p>{assignment.course_title} ({assignment.course_code})</p>
                      </div>
                      <span className="data-meta">Due: {formatDateOnly(assignment.due_date)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-text">No published assignments yet for your enrolled classes.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );

  const renderLearningSection = () => (
    <React.Fragment>
      <div className="dashboard-section">
        <h2 className="section-title">Learning Management</h2>
        
        <div className="dashboard-cards">
          <div className="card card-full">
            <div className="card-header">
              <h3>Learning Setup</h3>
              <span className="card-time">Live from profile + classes</span>
            </div>
            <div className="card-content">
              <div className="metric-grid">
                <div className="metric-item">
                  <span className="metric-label">Preferred subjects</span>
                  <strong className="metric-value">{formatDetail(student?.subjects)}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Availability days</span>
                  <strong className="metric-value">{formatDetail(student?.availability_days)}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">School average</span>
                  <strong className="metric-value">{formatDetail(student?.academic_average)}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Languages</span>
                  <strong className="metric-value">{formatDetail(student?.languages_spoken)}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Upcoming classes</span>
                  <strong className="metric-value">{upcomingClasses.length}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Recent assignments</span>
                  <strong className="metric-value">{recentAssignments.length}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Roadmap Milestones</h3>
            </div>
            <div className="card-content">
              <div className="functional-list compact">
                {upcomingMilestones.map((milestone) => (
                  <div className="roadmap-status-item" key={milestone.key}>
                    <div className="roadmap-status-head">
                      <strong>{milestone.title}</strong>
                      <span className="status-chip">{milestone.status}</span>
                    </div>
                    <p>{milestone.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Notifications Feed</h3>
            </div>
            <div className="card-content">
              {notifications.length ? (
                <div className="data-list">
                  {notifications.slice(0, 4).map((item) => (
                    <div className="data-item" key={item.id}>
                      <div>
                        <h4>{item.title || 'Update'}</h4>
                        <p>{item.message || 'New activity on your account.'}</p>
                      </div>
                      <span className="data-meta">{item.is_read ? 'Read' : 'New'}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-text">No notifications yet. Important updates will appear here.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );

  const renderTutoringSection = () => (
    <React.Fragment>
      <div className="dashboard-section">
        <h2 className="section-title">Tutoring Data</h2>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Progress Summary</h3>
            </div>
            <div className="card-content">
              <div className="metric-grid">
                <div className="metric-item">
                  <span className="metric-label">Completion score</span>
                  <strong className="metric-value">{profileChecks.percent}%</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Completed checks</span>
                  <strong className="metric-value">{profileChecks.completed}/{profileChecks.total}</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Assignment completion</span>
                  <strong className="metric-value">{recentAssignmentCompletionRate}%</strong>
                </div>
                <div className="metric-item">
                  <span className="metric-label">Average grade</span>
                  <strong className="metric-value">{averageCourseGrade ? `${averageCourseGrade}%` : 'N/A'}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Milestone Tracker</h3>
            </div>
            <div className="card-content">
              <div className="functional-list compact">
                {upcomingMilestones.map((milestone) => (
                  <div className="roadmap-status-item" key={milestone.key}>
                    <div className="roadmap-status-head">
                      <strong>{milestone.title}</strong>
                      <span className="status-chip">{milestone.status}</span>
                    </div>
                    <p>{milestone.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-cards">
          <div className="card card-full">
            <div className="card-header">
              <h3>Recommended Next Move</h3>
            </div>
            <div className="card-content">
              <div className="functional-list">
                {(nextActions[0] ? [nextActions[0]] : [{
                  title: 'Stay on track',
                  detail: 'Keep your account details current and monitor payment/approval updates.',
                  cta: 'Open account',
                  onClick: () => navigate('/student/account')
                }]).map((action) => (
                  <div className="functional-item" key={action.title}>
                    <div>
                      <h4>{action.title}</h4>
                      <p>{action.detail}</p>
                    </div>
                    <button className="card-button" onClick={action.onClick}>{action.cta}</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-cards">
          <div className="card card-full">
            <div className="card-header">
              <h3>Grade Breakdown</h3>
            </div>
            <div className="card-content">
              {grades.length ? (
                <div className="data-list">
                  {grades.map((gradeItem) => (
                    <div className="data-item" key={`${gradeItem.course_code}-${gradeItem.course_title}`}>
                      <div>
                        <h4>{gradeItem.course_title} ({gradeItem.course_code})</h4>
                        <p>{gradeItem.assignment_count} graded tasks</p>
                      </div>
                      <span className="data-meta">{gradeItem.grade === 'N/A' ? 'N/A' : `${gradeItem.grade}%`}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted-text">No grade data yet. Grades appear when submissions are evaluated.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );

  const renderAccountSection = () => {
    const paymentMessage = student?.sign_up_status === 'payment_pending'
      ? 'Your profile is saved and ready. You can still update any detail before completing Stripe checkout.'
      : student?.sign_up_status === 'paid' || student?.sign_up_status === 'active'
        ? 'Your enrollment payment has been completed and your account is unlocked.'
        : 'Your profile details are saved and will be used throughout your onboarding journey.';

    return (
      <React.Fragment>
        <div className="dashboard-section">
          <h2 className="section-title">Account Information</h2>

          <div className="dashboard-cards">
            <div className="card">
              <div className="card-header">
                <h3>Profile Information</h3>
              </div>
              <div className="card-content">
                <div className="profile-info">
                  <div className="profile-avatar">{displayInitials}</div>
                  <div className="profile-details">
                    <div className="profile-name">{displayName}</div>
                    <div className="profile-email">{formatDetail(student?.email || user?.email)}</div>
                    <div className="profile-school">Status: {formatStatus(student?.sign_up_status)}</div>
                  </div>
                </div>
                <div className="account-grid">
                  <div className="account-detail">
                    <span className="account-label">Student ID</span>
                    <strong className="account-value">{formatDetail(student?.student_id)}</strong>
                  </div>
                  <div className="account-detail">
                    <span className="account-label">Academic average</span>
                    <strong className="account-value">{formatDetail(student?.academic_average)}</strong>
                  </div>
                  <div className="account-detail account-detail-wide">
                    <span className="account-label">Home address</span>
                    <strong className="account-value">{formatDetail(student?.home_address)}</strong>
                  </div>
                  <div className="account-detail account-detail-wide">
                    <span className="account-label">Subjects</span>
                    <strong className="account-value">{formatDetail(student?.subjects)}</strong>
                  </div>
                  <div className="account-detail account-detail-wide">
                    <span className="account-label">Availability</span>
                    <strong className="account-value">{formatDetail(student?.availability_days)}</strong>
                  </div>
                </div>
                <div className="profile-actions">
                  <button className="card-button" onClick={() => navigate('/student/complete-profile')}>
                    Review or edit profile
                  </button>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>Parent / Guardian Details</h3>
              </div>
              <div className="card-content">
                <div className="account-grid">
                  <div className="account-detail">
                    <span className="account-label">Parent or guardian</span>
                    <strong className="account-value">{formatDetail(student?.parent_name)}</strong>
                  </div>
                  <div className="account-detail">
                    <span className="account-label">Phone</span>
                    <strong className="account-value">{formatDetail(student?.parent_phone)}</strong>
                  </div>
                  <div className="account-detail account-detail-wide">
                    <span className="account-label">Email</span>
                    <strong className="account-value">{formatDetail(student?.parent_email)}</strong>
                  </div>
                  <div className="account-detail account-detail-wide">
                    <span className="account-label">Languages spoken</span>
                    <strong className="account-value">{formatDetail(student?.languages_spoken)}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-cards">
            <div className="card">
              <div className="card-header">
                <h3>Enrollment & Payment</h3>
              </div>
              <div className="card-content">
                <div className="payment-info payment-info-stack">
                  <div className="payment-method">
                    <div className="payment-icon">💳</div>
                    <div className="payment-details">
                      <div className="payment-type">{formatStatus(student?.sign_up_status)}</div>
                      <div className="payment-number">{paymentMessage}</div>
                    </div>
                  </div>
                </div>
                <div className="profile-actions">
                  <button className="card-button" onClick={() => navigate('/student/complete-profile')}>
                    Update profile details
                  </button>
                  {student?.sign_up_status === 'payment_pending' ? (
                    <button className="card-button" onClick={() => navigate('/student/payment')}>
                      Continue to payment
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-cards">
            <div className="card">
              <div className="card-header">
                <h3>Help & Support</h3>
              </div>
              <div className="card-content">
                <div className="help-options">
                  <div className="help-option">
                    <div className="help-icon">❓</div>
                    <div className="help-title">FAQs</div>
                    <div className="help-desc">Find answers to common questions</div>
                  </div>
                  <div className="help-option">
                    <div className="help-icon">💬</div>
                    <div className="help-title">Live Chat</div>
                    <div className="help-desc">Chat with our support team</div>
                  </div>
                  <div className="help-option">
                    <div className="help-icon">📧</div>
                    <div className="help-title">Email Support</div>
                    <div className="help-desc">Send us a message</div>
                  </div>
                  <div className="help-option">
                    <div className="help-icon">📞</div>
                    <div className="help-title">Call Us</div>
                    <div className="help-desc">1-800-EDUCATTA</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </React.Fragment>
    );
  };

  const renderActiveSection = () => {
    switch (activeSection) {
      case 'home':
        return renderHomeSection();
      case 'learning':
        return renderLearningSection();
      case 'tutoring':
        return renderTutoringSection();
      case 'account':
        return renderAccountSection();
      default:
        return renderHomeSection();
    }
  };

  if (loading) {
    return (
      <div className="student-dashboard">
        <div className="dashboard-content">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="student-dashboard">
        <div className="dashboard-content">
          <div className="error-container">
            <h2>Error</h2>
            <p>{error}</p>
            <button onClick={() => navigate('/login')}>Go to Login</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="student-dashboard">
      <div className="dashboard-content">
        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <h1>Student Dashboard</h1>
            <p>Track onboarding, payments, classes, and progress in one place.</p>
          </div>
          <div className="header-actions">
            <div className="notification-icon">
              <span>🔔</span>
              {unreadNotificationsCount > 0 ? <span className="notification-badge">{unreadNotificationsCount}</span> : null}
            </div>
            <div className="user-menu">
              <div className="user-avatar">{displayInitials}</div>
            </div>
          </div>
        </div>
        
        {/* Use the new consolidated banner function here */}
        {actionBanner}
      {!actionBanner && (
        <div className="dashboard-section">
          <h2 className="section-title">Welcome to EduCatta</h2>
          
          <div className="dashboard-cards">
            <div className="card">
              <div className="card-header">
                <h3>Getting Started</h3>
              </div>
              <div className="card-content">
                <p>Welcome to your student dashboard! Here you can manage your learning journey.</p>
                <div className="getting-started-actions">
                  {student.sign_up_status === 'pending' && (
                    <button 
                      className="card-button" 
                      onClick={() => navigate('/student/book-interview')}
                    >
                      Book Your First Interview
                    </button>
                  )}
                  {student.sign_up_status === 'active' && (
                    <button 
                      className="card-button" 
                      onClick={() => navigate('/student/learning')}
                    >
                      Start Learning
                    </button>
                  )}
                  {student.sign_up_status === 'payment_pending' && (
                    <button
                      className="card-button"
                      onClick={() => navigate('/student/payment')}
                    >
                      Complete Payment
                    </button>
                  )}
                </div>
              </div>
            </div>
            
            <div className="card">
              <div className="card-header">
                <h3>Quick Links</h3>
              </div>
              <div className="card-content">
                <div className="quick-links">
                  <button className="quick-link" onClick={() => navigate('/student/account')}>
                    <span className="quick-link-icon">👤</span>
                    <span className="quick-link-text">Account Information</span>
                  </button>
                  <button className="quick-link" onClick={() => navigate('/student/complete-profile')}>
                    <span className="quick-link-icon">📝</span>
                    <span className="quick-link-text">Edit Profile</span>
                  </button>
                  <button className="quick-link" onClick={() => navigate('/student/learning')}>
                    <span className="quick-link-icon">📚</span>
                    <span className="quick-link-text">Learning Management</span>
                  </button>
                  <button className="quick-link" onClick={() => navigate('/student/tutoring')}>
                    <span className="quick-link-icon">📊</span>
                    <span className="quick-link-text">Tutoring Data</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {renderActiveSection()}

      </div>
    </div>
  );
};

export default StudentDashboard;