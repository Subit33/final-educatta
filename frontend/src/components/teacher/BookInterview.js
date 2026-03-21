import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/TeacherBookInterview.css';

const INTERVIEW_TIPS = [
  'Research our organization and values before the call.',
  'Prepare concrete examples from your teaching experience.',
  'Be ready to explain your teaching philosophy and approach.',
  'Write down thoughtful questions about the role and team.',
  'Join from a quiet space with stable internet and audio.'
];

const PREP_STEPS = [
  {
    title: 'Choose your interview slot',
    description: 'Pick the time that works best for you in the live calendar below.'
  },
  {
    title: 'Attend your interview',
    description: 'Meet the team and discuss your teaching experience and strengths.'
  },
  {
    title: 'Complete your milestones',
    description: 'After approval, complete milestones to unlock full platform access.'
  }
];

const BookInterview = () => {
  const [teacher, setTeacher] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [eventUri, setEventUri] = useState('');
  const [fetchingTeacher, setFetchingTeacher] = useState(true);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [calendlyScriptLoaded, setCalendlyScriptLoaded] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  const calendlyContainerRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchTeacherData = async () => {
      try {
        const response = await api.get('/teachers/me');
        const teacherData = response.data;
        
        setTeacher(teacherData);
        
        // Check if teacher already has an interview scheduled
        if (teacherData.interview_scheduled || teacherData.interview_status === 'scheduled') {
          // If interview is already scheduled, show details
          setBookingSuccess(true);
          setEventUri(teacherData.event_uri);
        }
        
        setFetchingTeacher(false);
      } catch (error) {
        console.error('Error fetching teacher data:', error);
        setFetchingTeacher(false);
        navigate('/login');
      }
    };

    fetchTeacherData();
  }, [navigate]);

  // Load Calendly script
  useEffect(() => {
    // Check if script is already in the document
    if (document.querySelector('script[src*="calendly"]')) {
      console.log('Calendly script already exists');
      setCalendlyScriptLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    script.onload = () => {
      console.log('Calendly script loaded successfully');
      setCalendlyScriptLoaded(true);
    };
    script.onerror = (e) => {
      console.error('Error loading Calendly script:', e);
    };
    document.body.appendChild(script);

    return () => {
      // Clean up script when component unmounts
      const existingScript = document.querySelector('script[src*="calendly"]');
      if (existingScript) {
        document.body.removeChild(existingScript);
      }
    };
  }, []);

  // Set up event listener for Calendly events
  useEffect(() => {
    window.addEventListener('message', handleCalendlyEvent);
    return () => {
      window.removeEventListener('message', handleCalendlyEvent);
    };
  }, []);

  const handleCalendlyEvent = (e) => {
    // Enhanced event handling to work with iframe
    if (e.origin === "https://calendly.com" && e.data.event && e.data.event.indexOf('calendly') === 0) {
      console.log('Received Calendly event:', e.data);
      
      if (e.data.event === 'calendly.event_scheduled') {
        console.log('Interview scheduled:', e.data.payload.event.uri);
        setEventUri(e.data.payload.event.uri);
        setBookingSuccess(true);
      }
    }
  };

  // Effect to automatically submit when event is booked
  useEffect(() => {
    const autoSubmitBooking = async () => {
      if (bookingSuccess && eventUri && !autoSubmitting) {
        setAutoSubmitting(true);
        try {
          console.log('Submitting interview booking with URI:', eventUri);
          const response = await api.post('/teachers/interview', { 
            eventUri
          });
          
          console.log('Interview booking response:', response.data);
          
          // Refresh teacher data to get updated interview details
          const teacherResponse = await api.get('/teachers/me');
          setTeacher(teacherResponse.data);
          
          // Reset states
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
        } catch (err) {
          console.error('Error booking interview:', err);
          console.error('Error response:', err.response?.data);
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
        }
      }
    };

    autoSubmitBooking();
  }, [bookingSuccess, eventUri, autoSubmitting]);

  // Helper function to generate calendar days
  const generateCalendarDays = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }
    
    // Add days of month
    for (let i = 1; i <= daysInMonth; i++) {
      const isToday = i === date.getDate();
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

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      if (typeof logout === 'function') {
        await logout();
      }
      navigate('/login');
    } catch (error) {
      console.error('Error during logout:', error);
      navigate('/login');
    } finally {
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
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

  const renderLogoutModal = () => (
    showLogoutModal && (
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
    )
  );

  if (fetchingTeacher) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading teacher information...</p>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="error-container">
        <div className="error-card">
          <h2>Error</h2>
          <p>Unable to load your teacher information.</p>
          <button onClick={() => navigate('/teacher/dashboard')} className="btn btn-secondary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Show interview details if booking was successful or interview is already scheduled
  if (teacher.interview_scheduled && teacher.event_uri) {
    return (
      <div className="book-interview-page teacher-book-interview-page">
        <div className="book-interview-shell">
          <section className="book-interview-hero teacher-success-hero">
            <div className="book-interview-hero-copy">
              <span className="book-interview-eyebrow">Interview confirmed</span>
              <h1>Interview Booked Successfully</h1>
              <p>
                Your interview slot is confirmed. Please check your email for invite details and
                join on time using the provided link.
              </p>
              <div className="book-interview-hero-actions">
                <div className="book-interview-user-chip">
                  <span className="book-interview-chip-label">Teacher</span>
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
                <span>Status</span>
                <strong>Scheduled</strong>
              </div>
              <div className="book-interview-summary-stat">
                <span>Date</span>
                <strong>
                  {teacher.interview_time
                    ? new Date(teacher.interview_time).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })
                    : 'Loading...'}
                </strong>
              </div>
              <div className="book-interview-summary-stat">
                <span>Duration</span>
                <strong>30 minutes</strong>
              </div>
            </div>
          </section>

          <section className="book-interview-content-grid">
            <div className="book-interview-main-column">
              <div className="book-interview-info-card primary teacher-success-details">
                <div className="book-interview-card-head">
                  <div>
                    <span className="book-interview-card-tag">Interview details</span>
                    <h2>Your confirmed session</h2>
                  </div>
                </div>
                <div className="teacher-success-row">
                  <span>Date</span>
                  <strong>
                    {teacher.interview_time
                      ? new Date(teacher.interview_time).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'Loading...'}
                  </strong>
                </div>
                <div className="teacher-success-row">
                  <span>Time</span>
                  <strong>
                    {teacher.interview_time
                      ? new Date(teacher.interview_time).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'Loading...'}
                    {' - '}
                    {teacher.end_time
                      ? new Date(teacher.end_time).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : teacher.interview_time
                      ? new Date(new Date(teacher.interview_time).getTime() + 30 * 60 * 1000).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'Loading...'}
                  </strong>
                </div>
                <div className="teacher-success-row">
                  <span>Status</span>
                  <strong className="status-badge scheduled">Scheduled</strong>
                </div>
              </div>

              <div className="book-interview-calendar-card teacher-success-calendar">
                <div className="book-interview-card-head">
                  <div>
                    <span className="book-interview-card-tag">Calendar preview</span>
                    <h2>Your interview date at a glance</h2>
                  </div>
                </div>
                <div className="mini-calendar">
                  <div className="calendar-header">
                    {teacher.interview_time
                      ? new Date(teacher.interview_time).toLocaleDateString('en-US', {
                          month: 'long',
                          year: 'numeric'
                        })
                      : 'Loading...'}
                  </div>
                  <div className="calendar-body">
                    <div className="calendar-weekdays">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                        <div key={day} className="weekday">{day}</div>
                      ))}
                    </div>
                    <div className="calendar-days">
                      {teacher.interview_time ? generateCalendarDays(new Date(teacher.interview_time)) : <div>Loading...</div>}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <aside className="book-interview-side-column">
              <div className="book-interview-note-card teacher-success-note">
                <h3>Before the interview</h3>
                <ul>
                  <li>Join 5 minutes early and test your mic/camera.</li>
                  <li>Keep examples of your teaching work ready.</li>
                  <li>Prepare a few questions about learner support and milestones.</li>
                </ul>
              </div>
            </aside>
          </section>

          {renderLogoutModal()}
        </div>
      </div>
    );
  }

  return (
    <div className="book-interview-page teacher-book-interview-page">
      <div className="book-interview-shell">
        <section className="book-interview-hero">
          <div className="book-interview-hero-copy">
            <span className="book-interview-eyebrow">Teacher onboarding</span>
            <h1>Book your teacher interview</h1>
            <p>
              Schedule your interview with the team so we can review your teaching background,
              communication style, and readiness for the next onboarding stage.
            </p>
            <div className="book-interview-hero-actions">
              <div className="book-interview-user-chip">
                <span className="book-interview-chip-label">Teacher</span>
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
              <strong>Complete milestones after approval</strong>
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
                  <span className="book-interview-card-tag">Teacher interview</span>
                  <h2>Your introduction session</h2>
                </div>
              </div>
              <p>
                This interview helps us understand your teaching background, subject confidence,
                and how you approach student learning and engagement.
              </p>
              <div className="book-interview-highlights">
                <div className="book-interview-highlight">
                  <strong>Profile review</strong>
                  <span>We align your strengths with learner needs and platform standards.</span>
                </div>
                <div className="book-interview-highlight">
                  <strong>Clear onboarding path</strong>
                  <span>Approved candidates move directly into milestone completion.</span>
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

            <div className="book-interview-calendar-card" ref={calendlyContainerRef}>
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
                    onLoad={() => console.log('Calendly iframe loaded')}
                  />
                ) : (
                  <div className="calendly-loading">
                    <div className="loading-spinner"></div>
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
                <li>Your booking is submitted automatically once the slot is confirmed.</li>
                <li>Join with the same email used for your Educatta account.</li>
                <li>After interview approval, your milestone journey will be unlocked.</li>
              </ul>
            </div>
          </aside>
        </section>

        {autoSubmitting && (
          <div className="submit-overlay">
            <div className="submit-overlay-card">
              <div className="submit-spinner"></div>
              <h3>Processing your booking</h3>
              <p>Please wait while your interview slot is being confirmed.</p>
            </div>
          </div>
        )}

        {renderLogoutModal()}
      </div>
    </div>
  );
};

export default BookInterview;