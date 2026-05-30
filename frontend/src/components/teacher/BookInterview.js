import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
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
    title: 'Read your modules',
    description: 'After interview approval, complete your modules and pass the quiz before milestones unlock.'
  }
];

const INTERVIEW_ACTION_REASONS = {
  cancel: [
    'Scheduling conflict',
    'Personal emergency',
    'Technical issue',
    'Need more preparation time',
    'Other'
  ],
  reschedule: [
    'Unexpected work commitment',
    'Internet/device issue',
    'Health reason',
    'Need a different time zone slot',
    'Other'
  ]
};

const BookInterview = () => {
  const [teacher, setTeacher] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [eventUri, setEventUri] = useState('');
  const [fetchingTeacher, setFetchingTeacher] = useState(true);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [calendlyScriptLoaded, setCalendlyScriptLoaded] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showInterviewActionModal, setShowInterviewActionModal] = useState(false);
  const [interviewActionType, setInterviewActionType] = useState('');
  const [interviewActionReasonCategory, setInterviewActionReasonCategory] = useState('');
  const [interviewActionCustomMessage, setInterviewActionCustomMessage] = useState('');
  const [interviewActionSubmitting, setInterviewActionSubmitting] = useState(false);
  
  const calendlyContainerRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout, updateTeacherStatus } = useAuth();

  useEffect(() => {
    const fetchTeacherData = async () => {
      try {
        const response = await api.get('/teachers/me');
        const teacherData = response.data;
        
        setTeacher(teacherData);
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
    const origin = String(e?.origin || '').toLowerCase();
    const isCalendlyOrigin = origin.includes('calendly.com') || origin.includes('calendly.eu');
    const calendlyEvent = e?.data?.event;

    if (!isCalendlyOrigin || typeof calendlyEvent !== 'string' || !calendlyEvent.startsWith('calendly.')) {
      return;
    }

    console.log('Received Calendly event:', e.data);

    if (calendlyEvent === 'calendly.event_scheduled') {
      const scheduledEventUri =
        e?.data?.payload?.event?.uri
        || e?.data?.payload?.scheduled_event?.uri
        || e?.data?.payload?.event_uri
        || '';

      console.log('Interview scheduled URI:', scheduledEventUri || '(missing in payload, backend fallback will be used)');
      setEventUri(scheduledEventUri);
      setBookingSuccess(true);
    }
  };

  // Effect to automatically submit when event is booked
  useEffect(() => {
    const autoSubmitBooking = async () => {
      if (bookingSuccess && !autoSubmitting) {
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
          toast.error(err.response?.data?.message || 'Failed to save your interview booking.');
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
        }
      }
    };

    autoSubmitBooking();
  }, [bookingSuccess, eventUri, autoSubmitting]);

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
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

  const openInterviewActionModal = (action) => {
    const normalizedAction = action === 'reschedule' ? 'reschedule' : 'cancel';
    setInterviewActionType(normalizedAction);
    setInterviewActionReasonCategory('');
    setInterviewActionCustomMessage('');
    setShowInterviewActionModal(true);
  };

  const closeInterviewActionModal = (forceClose = false) => {
    if (interviewActionSubmitting && !forceClose) {
      return;
    }

    setShowInterviewActionModal(false);
    setInterviewActionType('');
    setInterviewActionReasonCategory('');
    setInterviewActionCustomMessage('');
  };

  const confirmInterviewAction = async () => {
    if (!interviewActionType) {
      return;
    }

    if (!interviewActionReasonCategory) {
      toast.error(`Please select a ${interviewActionType} reason.`);
      return;
    }

    if (interviewActionReasonCategory === 'Other' && !interviewActionCustomMessage.trim()) {
      toast.error('Please describe your reason when selecting "Other".');
      return;
    }

    const reason = interviewActionReasonCategory === 'Other'
      ? interviewActionCustomMessage.trim()
      : interviewActionCustomMessage.trim()
        ? `${interviewActionReasonCategory}: ${interviewActionCustomMessage.trim()}`
        : interviewActionReasonCategory;

    try {
      setInterviewActionSubmitting(true);
      await api.post('/teachers/interview/cancel', {
        action: interviewActionType,
        reason
      });

      if (typeof updateTeacherStatus === 'function') {
        updateTeacherStatus('approved');
      }

      const teacherResponse = await api.get('/teachers/me');
      setTeacher(teacherResponse.data);

      closeInterviewActionModal(true);

      if (interviewActionType === 'cancel') {
        toast.success('Your interview has been cancelled. You can schedule again anytime.');
      } else {
        toast.success('Your interview has been released. Please choose a new time slot below.');
      }
    } catch (error) {
      console.error('Error updating interview booking:', error);
      toast.error(error.response?.data?.message || 'Failed to update interview booking.');
    } finally {
      setInterviewActionSubmitting(false);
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
      <div className="book-interview-modal-backdrop" onClick={cancelLogout}>
        <div className="book-interview-modal" onClick={(event) => event.stopPropagation()}>
          <button type="button" className="book-interview-modal-close" onClick={cancelLogout} aria-label="Close logout modal">
            ×
          </button>
          <div className="book-interview-modal-icon-shell">
            <span className="book-interview-modal-icon">↗</span>
          </div>
          <div className="book-interview-modal-badge">Teacher Portal</div>
          <h3>Ready to sign out?</h3>
          <p>We will keep your modules, milestones, interview progress, and account updates exactly where you left them.</p>
          <div className="book-interview-modal-note">
            <strong>Your progress is safe</strong>
            <span>You can come back later and continue without losing your place.</span>
          </div>
          <div className="book-interview-modal-actions">
            <button type="button" className="book-interview-modal-btn secondary" onClick={cancelLogout}>
              Stay here
            </button>
            <button type="button" className="book-interview-modal-btn danger" onClick={confirmLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    )
  );

  const renderInterviewActionModal = () => {
    if (!showInterviewActionModal || !interviewActionType) {
      return null;
    }

    const isCancel = interviewActionType === 'cancel';
    const actionLabel = isCancel ? 'Cancel Interview' : 'Reschedule Interview';
    const reasons = INTERVIEW_ACTION_REASONS[interviewActionType] || [];
    const confirmDisabled =
      interviewActionSubmitting ||
      !interviewActionReasonCategory ||
      (interviewActionReasonCategory === 'Other' && !interviewActionCustomMessage.trim());

    return (
      <div className="book-interview-modal-backdrop" onClick={closeInterviewActionModal}>
        <div className="book-interview-modal interview-action-modal" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="book-interview-modal-close"
            onClick={closeInterviewActionModal}
            aria-label="Close interview action modal"
            disabled={interviewActionSubmitting}
          >
            ×
          </button>

          <div className="book-interview-modal-icon-shell">
            <span className="book-interview-modal-icon">{isCancel ? '!' : '↺'}</span>
          </div>
          <div className="book-interview-modal-badge">Interview request</div>
          <h3>{actionLabel}</h3>
          <p>
            {isCancel
              ? 'Let us know why you need to cancel this interview. You can book a new slot anytime.'
              : 'Tell us why you need another slot. Once confirmed, your current booking will be released.'}
          </p>

          <div className="interview-action-modal-warning">
            <strong>{isCancel ? 'Important' : 'Heads up'}</strong>
            <span>
              {isCancel
                ? 'Your current slot will be cancelled immediately after confirmation.'
                : 'Your current slot will be removed so you can pick a new one below.'}
            </span>
          </div>

          <div className="interview-action-form-group">
            <label htmlFor="interviewActionReason">Reason category</label>
            <select
              id="interviewActionReason"
              value={interviewActionReasonCategory}
              onChange={(event) => setInterviewActionReasonCategory(event.target.value)}
              disabled={interviewActionSubmitting}
            >
              <option value="">Select a reason</option>
              {reasons.map((reasonOption) => (
                <option key={reasonOption} value={reasonOption}>
                  {reasonOption}
                </option>
              ))}
            </select>
          </div>

          <div className="interview-action-form-group">
            <label htmlFor="interviewActionMessage">
              Additional message {interviewActionReasonCategory === 'Other' ? '(Required)' : '(Optional)'}
            </label>
            <textarea
              id="interviewActionMessage"
              rows={4}
              placeholder={
                interviewActionReasonCategory === 'Other'
                  ? 'Please provide the reason for your request'
                  : 'Add any scheduling details that can help the team'
              }
              value={interviewActionCustomMessage}
              onChange={(event) => setInterviewActionCustomMessage(event.target.value)}
              disabled={interviewActionSubmitting}
            />
          </div>

          <div className="book-interview-modal-actions interview-action-modal-actions">
            <button
              type="button"
              className="book-interview-modal-btn secondary"
              onClick={closeInterviewActionModal}
              disabled={interviewActionSubmitting}
            >
              Keep current slot
            </button>
            <button
              type="button"
              className={`book-interview-modal-btn ${isCancel ? 'danger' : 'primary'}`}
              onClick={confirmInterviewAction}
              disabled={confirmDisabled}
            >
              {interviewActionSubmitting ? 'Submitting...' : actionLabel}
            </button>
          </div>
        </div>
      </div>
    );
  };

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
              <div className="book-interview-summary-stat is-last-stat">
                <span>Duration</span>
                <strong>30 minutes</strong>
              </div>
              <div className="book-interview-summary-mini-calendar">
                <div className="book-interview-mini-calendar-chip" aria-hidden="true">
                  <span>
                    {teacher.interview_time
                      ? new Date(teacher.interview_time).toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
                      : '---'}
                  </span>
                  <strong>
                    {teacher.interview_time
                      ? new Date(teacher.interview_time).toLocaleDateString('en-US', { day: '2-digit' })
                      : '--'}
                  </strong>
                </div>
                <div className="book-interview-mini-calendar-copy">
                  <span>Calendar</span>
                  <strong>
                    {teacher.interview_time
                      ? new Date(teacher.interview_time).toLocaleString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'Loading...'}
                  </strong>
                </div>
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

                <div className="teacher-success-row" style={{ display: 'block' }}>
                  <span style={{ display: 'block', marginBottom: '8px' }}>Need to make a change?</span>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => openInterviewActionModal('reschedule')}
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      className="btn btn-error"
                      onClick={() => openInterviewActionModal('cancel')}
                    >
                      Cancel Interview
                    </button>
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
                  <li>Prepare a few questions about learner support, onboarding, and teaching expectations.</li>
                </ul>
              </div>
            </aside>
          </section>

          {renderLogoutModal()}
          {renderInterviewActionModal()}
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
              <strong>Modules, then quiz, then milestones</strong>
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
                  <span>Approved candidates move into modules, then pass the quiz before milestones.</span>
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
                <li>After interview approval, your modules and quiz unlock before milestones.</li>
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