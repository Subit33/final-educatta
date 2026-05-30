import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/StudentInterviewDetails.css';

const INTERVIEW_PREP_TIPS = [
  'Join 5–10 minutes early and test your audio/video setup.',
  'Prepare clear feedback from your trial experience.',
  'Bring your goals and priorities for the next study phase.',
  'Use a quiet place and reliable internet connection.',
  'Keep a few questions ready for the final review discussion.'
];

const StudentInterviewDetails = () => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const response = await api.get('/students/me');
        const studentData = response.data;

        setStudent(studentData);

        if (!studentData.has_scheduled_second_interview) {
          navigate('/student/dashboard', { replace: true });
          return;
        }

        setLoading(false);
      } catch (error) {
        console.error('Error fetching student data:', error);
        setLoading(false);
        navigate('/login');
      }
    };

    fetchStudentData();
  }, [navigate]);

  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'logout') {
        localStorage.removeItem('hasScheduledSecondInterview');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const handleLogoutClick = (e) => {
    e.preventDefault();
    setShowLogoutModal(true);
  };

  const confirmLogout = async (e) => {
    e.preventDefault();
    try {
      if (typeof logout === 'function') {
        await logout();
      }
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Error during logout:', error);
      navigate('/login', { replace: true });
    } finally {
      setShowLogoutModal(false);
    }
    };

  const cancelLogout = (e) => {
    e.preventDefault();
    setShowLogoutModal(false);
  };

  if (loading) {
    return (
      <div className="student-interview-state">
        <div className="student-interview-state-card">
          <div className="student-interview-spinner" />
          <h2>Loading your interview details</h2>
          <p>Please wait while we fetch your scheduled interview information.</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="student-interview-state">
        <div className="student-interview-state-card error">
          <h2>Unable to load interview details</h2>
          <p>Unable to load your interview details.</p>
          <button onClick={() => navigate('/student/dashboard')} className="student-interview-btn primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const interviewDate = student.interview_time ? new Date(student.interview_time) : null;
  const formattedDate = interviewDate ? interviewDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }) : 'N/A';

  const formattedTime = interviewDate ? interviewDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  }) : 'N/A';

  const now = new Date();
  const daysUntilInterview = interviewDate
    ? Math.max(0, Math.ceil((interviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : null;

  const statusLabel = student.sign_up_status === 'pending_approval' ? 'Pending approval' : 'Trial active';

  const generateCalendarDays = () => {
    if (!interviewDate) return [];

    const year = interviewDate.getFullYear();
    const month = interviewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push({ key: `empty-${i}`, empty: true });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const isInterviewDay = i === interviewDate.getDate();
      const isToday =
        new Date().getDate() === i &&
        new Date().getMonth() === month &&
        new Date().getFullYear() === year;

      days.push({ key: `day-${i}`, day: i, isInterviewDay, isToday, empty: false });
    }

    return days;
  };

  return (
    <div className="student-interview-page">
      <div className="student-interview-shell">
        <section className="student-interview-hero">
          <div className="student-interview-hero-copy">
            <span className="student-interview-eyebrow">Final interview</span>
            <h1>Your interview details</h1>
            <p>
              Everything you need for your scheduled second interview is here. Review the date,
              time, and preparation notes before your session.
            </p>
            <div className="student-interview-hero-actions">
              <div className="student-interview-user-chip">
                <span className="student-interview-chip-label">Student</span>
                <strong>{user?.first_name} {user?.last_name}</strong>
              </div>
              <button className="student-interview-logout" onClick={handleLogoutClick} type="button">
                <span className="logout-icon">🚪</span>
                Logout
              </button>
            </div>
          </div>

          <div className="student-interview-summary-card">
            <div className="student-interview-summary-stat">
              <span>Status</span>
              <strong>{statusLabel}</strong>
            </div>
            <div className="student-interview-summary-stat">
              <span>Interview type</span>
              <strong>Second interview</strong>
            </div>
            <div className="student-interview-summary-stat">
              <span>Starts in</span>
              <strong>{daysUntilInterview !== null ? `${daysUntilInterview} day${daysUntilInterview === 1 ? '' : 's'}` : 'N/A'}</strong>
            </div>
          </div>
        </section>

        <section className="student-interview-content-grid">
          <div className="student-interview-main-column">
            <div className="student-interview-info-card">
              <div className="student-interview-card-head">
                <div>
                  <span className="student-interview-card-tag">Interview schedule</span>
                  <h2>Second interview confirmed</h2>
                </div>
              </div>

              <div className="student-interview-info-grid">
                <div className="student-interview-info-item">
                  <span className="student-interview-info-label">Date</span>
                  <strong>{formattedDate}</strong>
                </div>
                <div className="student-interview-info-item">
                  <span className="student-interview-info-label">Time</span>
                  <strong>{formattedTime}</strong>
                </div>
                <div className="student-interview-info-item">
                  <span className="student-interview-info-label">Type</span>
                  <strong>Second interview</strong>
                </div>
                <div className="student-interview-info-item">
                  <span className="student-interview-info-label">Booking status</span>
                  <strong className="status-ok">Scheduled</strong>
                </div>
              </div>
            </div>

            <div className="student-interview-calendar-card">
              <div className="student-interview-card-head">
                <div>
                  <span className="student-interview-card-tag muted">Calendar</span>
                  <h2>Interview month view</h2>
                </div>
              </div>

              <div className="student-interview-calendar-shell">
                <div className="student-interview-calendar-header">
                  <h3>{interviewDate ? interviewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Month'}</h3>
                </div>

                <div className="student-interview-calendar-weekdays">
                  <div>Sun</div>
                  <div>Mon</div>
                  <div>Tue</div>
                  <div>Wed</div>
                  <div>Thu</div>
                  <div>Fri</div>
                  <div>Sat</div>
                </div>

                <div className="student-interview-calendar-days">
                  {generateCalendarDays().map((calendarCell) => (
                    <div
                      key={calendarCell.key}
                      className={`student-interview-calendar-day ${calendarCell.empty ? 'empty' : ''} ${calendarCell.isToday ? 'today' : ''} ${calendarCell.isInterviewDay ? 'interview-day' : ''}`}
                    >
                      {!calendarCell.empty ? calendarCell.day : ''}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <aside className="student-interview-side-column">
            <div className="student-interview-tips-card">
              <div className="student-interview-card-head">
                <div>
                  <span className="student-interview-card-tag muted">Preparation</span>
                  <h2>Interview tips</h2>
                </div>
              </div>
              <div className="student-interview-tips-list">
                {INTERVIEW_PREP_TIPS.map((tip, index) => (
                  <div key={tip} className="student-interview-tip-item">
                    <span>{index + 1}</span>
                    <p>{tip}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="student-interview-note-card">
              <h3>What to expect</h3>
              <ul>
                <li>This interview is part of your final account activation flow.</li>
                <li>The team reviews your readiness and learning goals.</li>
                <li>You will receive the activation outcome after the review.</li>
              </ul>
              <button
                type="button"
                className="student-interview-btn secondary"
                onClick={() => navigate('/student/dashboard')}
              >
                Back to dashboard
              </button>
            </div>
          </aside>
        </section>

        {showLogoutModal && (
          <div className="student-interview-modal-backdrop">
            <div className="student-interview-modal">
              <h3>Confirm logout</h3>
              <p>Are you sure you want to log out now?</p>
              <div className="student-interview-modal-actions">
                <button className="student-interview-btn secondary" onClick={cancelLogout}>
                  Cancel
                </button>
                <button className="student-interview-btn danger" onClick={confirmLogout}>
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentInterviewDetails;