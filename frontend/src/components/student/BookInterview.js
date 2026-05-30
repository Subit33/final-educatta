import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/BookInterview.css';

const INTERVIEW_TIPS = [
  'Research our organization and values before the call.',
  'Prepare a few highlights from your academic journey.',
  'Be ready to talk about your learning style and goals.',
  'Write down questions you want to ask during the interview.',
  'Join from a quiet place with a stable internet connection.'
];

const PREP_STEPS = [
  {
    title: 'Book your slot',
    description: 'Choose a time that works best for you in the live calendar below.'
  },
  {
    title: 'Attend your interview',
    description: 'Meet the team and talk through your goals, needs, and expectations.'
  },
  {
    title: 'Start your trial',
    description: 'Once approved, you can move into your 7-day trial experience.'
  }
];

const BookInterview = () => {
  const [student, setStudent] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [eventUri, setEventUri] = useState('');
  const [scheduledInterviewTime, setScheduledInterviewTime] = useState(null);
  const [fetchingStudent, setFetchingStudent] = useState(true);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [calendlyScriptLoaded, setCalendlyScriptLoaded] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const response = await api.get('/students/me');
        const studentData = response.data;

        setStudent(studentData);
        setScheduledInterviewTime(studentData.interview_time || null);

        // Keep route guards in sync with latest backend status.
        if (studentData.sign_up_status) {
          localStorage.setItem('studentStatus', studentData.sign_up_status);
        }
        if (typeof studentData.profile_completed === 'boolean') {
          localStorage.setItem('profileCompleted', studentData.profile_completed ? 'true' : 'false');
        }

        if (studentData.interview_status && studentData.interview_status !== 'pending') {
          if (studentData.trial_start_date) {
            setFetchingStudent(false);
            navigate('/student/dashboard', { replace: true });
            return;
          }

          setFetchingStudent(false);
          return;
        }

        setFetchingStudent(false);
      } catch (error) {
        console.error('Error fetching student data:', error);
        setFetchingStudent(false);
        navigate('/login');
      }
    };

    fetchStudentData();
  }, [navigate]);

  useEffect(() => {
    if (document.querySelector('script[src*="calendly"]')) {
      setCalendlyScriptLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    script.onload = () => {
      setCalendlyScriptLoaded(true);
    };
    script.onerror = (error) => {
      console.error('Error loading Calendly script:', error);
    };
    document.body.appendChild(script);

    return () => {
      const existingScript = document.querySelector('script[src*="calendly"]');
      if (existingScript) {
        document.body.removeChild(existingScript);
      }
    };
  }, []);

  useEffect(() => {
    const handleCalendlyEvent = (event) => {
      if (event.origin === 'https://calendly.com' && event.data.event && event.data.event.indexOf('calendly') === 0) {
        if (event.data.event === 'calendly.event_scheduled') {
          setEventUri(event.data.payload.event.uri);
          setBookingSuccess(true);
        }
      }
    };

    window.addEventListener('message', handleCalendlyEvent);
    return () => {
      window.removeEventListener('message', handleCalendlyEvent);
    };
  }, []);

  useEffect(() => {
    const autoSubmitBooking = async () => {
      if (bookingSuccess && eventUri && !autoSubmitting) {
        setAutoSubmitting(true);
        try {
          const bookingResponse = await api.post('/students/interview', {
            eventUri,
            isSecondInterview: false
          });

          const bookedTime = bookingResponse?.data?.interview?.start_time || null;
          if (bookedTime) {
            setScheduledInterviewTime(bookedTime);
          }

          const studentResponse = await api.get('/students/me');
          setStudent(studentResponse.data);
          setScheduledInterviewTime(studentResponse.data?.interview_time || bookedTime);
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);

          localStorage.setItem('studentStatus', 'interview_scheduled');
        } catch (error) {
          console.error('Error booking interview:', error);
          alert(`Error booking interview: ${error.response?.data?.message || error.message}`);
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
        }
      }
    };

    autoSubmitBooking();
  }, [bookingSuccess, eventUri, autoSubmitting]);

  const handleLogoutClick = (event) => {
    event.preventDefault();
    setShowLogoutModal(true);
  };

  const confirmLogout = async (event) => {
    event.preventDefault();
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

  const cancelLogout = (event) => {
    event.preventDefault();
    setShowLogoutModal(false);
  };

  const handleRefreshStatus = (event) => {
    event.preventDefault();
    window.location.reload();
  };

  const getCalendlyUrl = () => {
    const baseUrl = 'https://calendly.com/arynqis33/30min';
    const params = new URLSearchParams({
      embed_type: 'inline',
      embed_domain: window.location.hostname,
      name: `${user.first_name} ${user.last_name}`,
      email: user.email
    });

    return `${baseUrl}?${params.toString()}`;
  };

  const generateCalendarDays = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const isToday =
        i === today.getDate() &&
        month === today.getMonth() &&
        year === today.getFullYear();
      const isInterviewDay = i === date.getDate();

      days.push(
        <div
          key={i}
          className={`calendar-day ${isToday ? 'today' : ''} ${isInterviewDay ? 'interview-day' : ''}`}
        >
          {i}
        </div>
      );
    }

    return days;
  };

  if (fetchingStudent) {
    return (
      <div className="book-interview-state">
        <div className="book-interview-state-card">
          <div className="loading-spinner" />
          <h2>Loading your interview workspace</h2>
          <p>Please wait while the page prepares your booking details.</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="book-interview-state">
        <div className="book-interview-state-card error">
          <h2>Unable to load your booking page</h2>
          <p>Please refresh the page or sign in again.</p>
        </div>
      </div>
    );
  }

  if (bookingSuccess) {
    const bookedAt = scheduledInterviewTime ? new Date(scheduledInterviewTime) : null;

    return (
      <div className="book-interview-state">
        <div className="book-interview-state-card success">
          <div className="loading-spinner" />
          <h2>Interview booked successfully</h2>
          <p>Your first interview has been scheduled.</p>
          {bookedAt && (
            <p>
              Confirmed for {bookedAt.toLocaleString(undefined, {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (student && student.interview_status && student.interview_status !== 'pending' && !student.trial_start_date) {
    const interviewDateTime = student.interview_time || scheduledInterviewTime;

    return (
      <div className="book-interview-state">
        <div className="book-interview-state-card awaiting">
          <div className="awaiting-layout">
            <div className="awaiting-primary">
              <span className="awaiting-status-pill">Application status</span>
              <div className="awaiting-icon">
                <i className="fas fa-calendar-check" aria-hidden="true"></i>
              </div>
              <h2>Interview Scheduled. Awaiting Admin Approval.</h2>
              <p>
                Your interview booking is confirmed. The admin team will review your onboarding
                status and unlock dashboard access after approval.
              </p>

              {interviewDateTime && (
                <div className="awaiting-interview-time">
                  <span>Confirmed interview time</span>
                  <strong>
                    {new Date(interviewDateTime).toLocaleString(undefined, {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </strong>
                </div>
              )}

              <div className="awaiting-actions">
                <button
                  className="awaiting-refresh-btn"
                  type="button"
                  onClick={handleRefreshStatus}
                >
                  <i className="fas fa-rotate-right" aria-hidden="true"></i>
                  Refresh status
                </button>
                <button
                  className="awaiting-logout-btn"
                  type="button"
                  onClick={handleLogoutClick}
                >
                  <i className="fas fa-sign-out-alt" aria-hidden="true"></i>
                  Sign out
                </button>
              </div>
              <p className="awaiting-action-note">You can sign back in anytime to check approval updates.</p>
            </div>

            <div className="awaiting-secondary">
              {interviewDateTime && (
                <div className="awaiting-calendar">
                  <div className="mini-calendar">
                    <div className="calendar-header">
                      {new Date(interviewDateTime).toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric'
                      })}
                    </div>
                    <div className="calendar-body">
                      <div className="calendar-weekdays">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                          <div key={day} className="weekday">{day}</div>
                        ))}
                      </div>
                      <div className="calendar-days">
                        {generateCalendarDays(new Date(interviewDateTime))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="awaiting-steps">
                <div className="awaiting-step done">
                  <i className="fas fa-check-circle" aria-hidden="true"></i>
                  <span>Account created</span>
                </div>
                <div className="awaiting-step done">
                  <i className="fas fa-check-circle" aria-hidden="true"></i>
                  <span>Interview booked</span>
                </div>
                <div className="awaiting-step pending">
                  <i className="fas fa-clock" aria-hidden="true"></i>
                  <span>Pending admin review</span>
                </div>
                <div className="awaiting-step locked">
                  <i className="fas fa-lock" aria-hidden="true"></i>
                  <span>Dashboard access will unlock after approval</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {showLogoutModal && (
          <div className="awaiting-admin-modal-overlay" onClick={cancelLogout}>
            <div className="awaiting-admin-modal" onClick={(e) => e.stopPropagation()}>
              <div className="awaiting-admin-modal-header">
                <h3>Confirm Logout</h3>
              </div>
              <div className="awaiting-admin-modal-body">
                <p>Are you sure you want to logout?</p>
              </div>
              <div className="awaiting-admin-modal-footer">
                <button type="button" onClick={cancelLogout} className="awaiting-admin-btn awaiting-admin-btn-secondary">Cancel</button>
                <button type="button" onClick={confirmLogout} className="awaiting-admin-btn awaiting-admin-btn-primary">Logout</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="book-interview-page">
      <div className="book-interview-shell">
        <section className="book-interview-hero">
          <div className="book-interview-hero-copy">
            <span className="book-interview-eyebrow">Student onboarding</span>
            <h1>Book your first interview</h1>
            <p>
              Start your journey with a guided interview so the team can understand your goals,
              expectations, and the best next step for your learning path.
            </p>
            <div className="book-interview-hero-actions">
              <div className="book-interview-user-chip">
                <span className="book-interview-chip-label">Student</span>
                <strong>{user.first_name} {user.last_name}</strong>
              </div>
              <button className="book-interview-logout" onClick={handleLogoutClick} type="button">
                <span className="logout-icon">🚪</span>
                Logout
              </button>
            </div>
          </div>

          <div className="book-interview-summary-card">
            <div className="book-interview-summary-stat">
              <span>Current stage</span>
              <strong>Interview booking</strong>
            </div>
            <div className="book-interview-summary-stat">
              <span>Next step</span>
              <strong>7-day trial after approval</strong>
            </div>
            <div className="book-interview-summary-stat">
              <span>Format</span>
              <strong>Live Calendly booking</strong>
            </div>
          </div>
        </section>

        <section className="book-interview-content-grid">
          <div className="book-interview-main-column">
            <div className="book-interview-info-card primary">
              <div className="book-interview-card-head">
                <div>
                  <span className="book-interview-card-tag">First interview</span>
                  <h2>Your introduction session</h2>
                </div>
              </div>
              <p>
                This first conversation helps us understand your academic background, preferred learning style,
                and what kind of support will help you most.
              </p>
              <div className="book-interview-highlights">
                <div className="book-interview-highlight">
                  <strong>Personalized review</strong>
                  <span>Your goals and needs are discussed in detail.</span>
                </div>
                <div className="book-interview-highlight">
                  <strong>Smooth onboarding</strong>
                  <span>Approved students move into a guided trial experience.</span>
                </div>
              </div>
            </div>

            <div className="book-interview-steps-card">
              <div className="book-interview-card-head">
                <div>
                  <span className="book-interview-card-tag muted">What happens next</span>
                  <h2>Your booking flow</h2>
                </div>
              </div>
              <div className="book-interview-steps-grid">
                {PREP_STEPS.map((step, index) => (
                  <div key={step.title} className="book-interview-step">
                    <span className="book-interview-step-number">0{index + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="book-interview-calendar-card">
              <div className="book-interview-card-head">
                <div>
                  <span className="book-interview-card-tag">Live scheduler</span>
                  <h2>Select your interview time</h2>
                </div>
                <span className="book-interview-calendar-status">
                  {calendlyScriptLoaded ? 'Calendar ready' : 'Loading calendar'}
                </span>
              </div>

              <div className="calendly-container">
                {calendlyScriptLoaded ? (
                  <iframe
                    src={getCalendlyUrl()}
                    frameBorder="0"
                    width="100%"
                    height="760px"
                    title="Book an Interview"
                  />
                ) : (
                  <div className="calendly-loading">
                    <div className="loading-spinner" />
                    <p>Loading booking calendar...</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <aside className="book-interview-side-column">
            <div className="book-interview-tips-card">
              <div className="book-interview-card-head">
                <div>
                  <span className="book-interview-card-tag muted">Preparation</span>
                  <h2>Interview tips</h2>
                </div>
              </div>
              <div className="book-interview-tips-list">
                {INTERVIEW_TIPS.map((tip, index) => (
                  <div key={tip} className="book-interview-tip-item">
                    <span>{index + 1}</span>
                    <p>{tip}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="book-interview-note-card">
              <h3>Good to know</h3>
              <ul>
                <li>Your booking is submitted automatically after the slot is confirmed.</li>
                <li>You can join using the same email used for your account.</li>
                <li>After approval, your dashboard will unlock the next onboarding stage.</li>
              </ul>
            </div>
          </aside>
        </section>

        {autoSubmitting && (
          <div className="submit-overlay">
            <div className="submit-overlay-card">
              <div className="submit-spinner" />
              <h3>Processing your booking</h3>
              <p>Please wait while your interview slot is being confirmed.</p>
            </div>
          </div>
        )}

        {showLogoutModal && (
          <div className="book-interview-modal-backdrop">
            <div className="book-interview-modal">
              <h3>Confirm logout</h3>
              <p>Are you sure you want to leave the booking flow and log out?</p>
              <div className="book-interview-modal-actions">
                <button type="button" className="book-interview-modal-btn secondary" onClick={cancelLogout}>
                  Cancel
                </button>
                <button type="button" className="book-interview-modal-btn danger" onClick={confirmLogout}>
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

export default BookInterview;
