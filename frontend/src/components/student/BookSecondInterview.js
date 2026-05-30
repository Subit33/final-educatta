import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/BookInterview.css';

const SECOND_INTERVIEW_TIPS = [
  'Reflect on your trial period so you can share what worked well.',
  'Prepare a few examples of where you need extra support.',
  'Be clear about your long-term learning goals.',
  'Join from a quiet place with a stable internet connection.',
  'Keep your camera and microphone ready before the call starts.'
];

const SECOND_INTERVIEW_STEPS = [
  {
    title: 'Choose a timeslot',
    description: 'Pick a convenient time from the live calendar below.'
  },
  {
    title: 'Attend your final interview',
    description: 'Discuss your trial feedback and learning priorities.'
  },
  {
    title: 'Await final activation',
    description: 'After review, your account is moved to full access.'
  }
];

const BookSecondInterview = () => {
  const [student, setStudent] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [eventUri, setEventUri] = useState('');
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

        const canAccessPage = 
          (studentData.profile_completed && studentData.sign_up_status === 'pending_approval') ||
          studentData.sign_up_status === 'trial';

        if (!canAccessPage) {
          navigate('/student/dashboard', { replace: true });
          return;
        }

        if (studentData.second_interview_completed) {
          navigate('/student/dashboard', { replace: true });
          return;
        }

        if (studentData.has_scheduled_second_interview) {
          navigate('/student/interview-details', { replace: true });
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
    script.onerror = (e) => {
      console.error('Error loading Calendly script:', e);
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
    const handleCalendlyEvent = (e) => {
      if (e.origin === "https://calendly.com" && e.data.event && e.data.event.indexOf('calendly') === 0) {
        if (e.data.event === 'calendly.event_scheduled') {
          setEventUri(e.data.payload.event.uri);
          setBookingSuccess(true);
        }
      }
    };

    window.addEventListener('message', handleCalendlyEvent);
    return () => {
      window.removeEventListener('message', handleCalendlyEvent);
    };
  }, []);

  // Effect to automatically submit when event is booked
  useEffect(() => {
    const autoSubmitBooking = async () => {
      if (bookingSuccess && eventUri && !autoSubmitting) {
        setAutoSubmitting(true);
        try {
          await api.post('/students/interview', {
            eventUri,
            isSecondInterview: true 
          });

          localStorage.setItem('hasScheduledSecondInterview', 'true');

          const studentResponse = await api.get('/students/me');
          setStudent(studentResponse.data);

          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);

          setTimeout(() => {
            navigate('/student/interview-details');
          }, 2000);
        } catch (err) {
          console.error('Error booking second interview:', err);
          alert(`Error booking second interview: ${err.response?.data?.message || err.message}`);
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
        }
      }
    };

    autoSubmitBooking();
  }, [bookingSuccess, eventUri, autoSubmitting, navigate]);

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
    console.log('Cancelling logout');
    setShowLogoutModal(false);
  };

  if (fetchingStudent) {
    return (
      <div className="book-interview-state">
        <div className="book-interview-state-card">
          <div className="loading-spinner" />
          <h2>Loading your interview workspace</h2>
          <p>Please wait while we prepare your second interview booking.</p>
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
    return (
      <div className="book-interview-state">
        <div className="book-interview-state-card success">
          <div className="loading-spinner" />
          <h2>Second interview booked</h2>
          <p>Your slot is confirmed. Redirecting you to interview details now.</p>
        </div>
      </div>
    );
  }

  const getCalendlyUrl = () => {
    const baseUrl = 'https://calendly.com/arynqis33/30min';
    const params = new URLSearchParams({
      embed_type: 'inline',
      embed_domain: window.location.hostname,
      name: `${user?.first_name || ''} ${user?.last_name || ''}`.trim(),
      email: user?.email || '',
    });

    return `${baseUrl}?${params.toString()}`;
  };

  const stageText = student.sign_up_status === 'trial' ? 'Trial active' : 'Pending approval';

  return (
    <div className="book-interview-page">
      <div className="book-interview-shell">
        <section className="book-interview-hero">
          <div className="book-interview-hero-copy">
            <span className="book-interview-eyebrow">Final onboarding step</span>
            <h1>Book your second interview</h1>
            <p>
              This final interview helps us review your progress, align on next goals,
              and complete your account activation process.
            </p>
            <div className="book-interview-hero-actions">
              <div className="book-interview-user-chip">
                <span className="book-interview-chip-label">Student</span>
                <strong>{user?.first_name} {user?.last_name}</strong>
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
              <strong>{stageText}</strong>
            </div>
            <div className="book-interview-summary-stat">
              <span>Interview type</span>
              <strong>Second interview</strong>
            </div>
            <div className="book-interview-summary-stat">
              <span>Outcome</span>
              <strong>Final account activation review</strong>
            </div>
          </div>
        </section>

        <section className="book-interview-content-grid">
          <div className="book-interview-main-column">
            <div className="book-interview-info-card primary">
              <div className="book-interview-card-head">
                <div>
                  <span className="book-interview-card-tag">Second interview</span>
                  <h2>Final activation discussion</h2>
                </div>
              </div>
              <p>
                Your second interview is the final checkpoint before full activation. We review your trial experience,
                confirm your learning goals, and make sure your plan is fully aligned.
              </p>
              <div className="book-interview-highlights">
                <div className="book-interview-highlight">
                  <strong>Progress reflection</strong>
                  <span>Share what helped most during the trial period.</span>
                </div>
                <div className="book-interview-highlight">
                  <strong>Activation readiness</strong>
                  <span>Successful completion moves your account to the next stage.</span>
                </div>
              </div>
            </div>

            <div className="book-interview-steps-card">
              <div className="book-interview-card-head">
                <div>
                  <span className="book-interview-card-tag muted">What happens next</span>
                  <h2>Your final booking flow</h2>
                </div>
              </div>
              <div className="book-interview-steps-grid">
                {SECOND_INTERVIEW_STEPS.map((step, index) => (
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
                  <h2>Select your second interview time</h2>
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
                    title="Book a Second Interview"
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
                  <h2>Second interview tips</h2>
                </div>
              </div>
              <div className="book-interview-tips-list">
                {SECOND_INTERVIEW_TIPS.map((tip, index) => (
                  <div key={tip} className="book-interview-tip-item">
                    <span>{index + 1}</span>
                    <p>{tip}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="book-interview-note-card">
              <h3>Status snapshot</h3>
              <ul>
                <li>Current account stage: {student.sign_up_status === 'trial' ? 'Trial active' : 'Pending approval'}.</li>
                {student.trial_end_date && student.sign_up_status === 'trial' && (
                  <li>Trial ends on {new Date(student.trial_end_date).toLocaleDateString()}.</li>
                )}
                <li>Your booking is submitted automatically after Calendly confirmation.</li>
              </ul>
            </div>
          </aside>
        </section>

        {autoSubmitting && (
          <div className="submit-overlay">
            <div className="submit-overlay-card">
              <div className="submit-spinner" />
              <h3>Processing your booking</h3>
              <p>Please wait while your second interview slot is being confirmed.</p>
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

export default BookSecondInterview;