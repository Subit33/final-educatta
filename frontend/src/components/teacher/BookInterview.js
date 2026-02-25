import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/TeacherBookInterview.css';

const BookInterview = () => {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [eventUri, setEventUri] = useState('');
  const [fetchingTeacher, setFetchingTeacher] = useState(true);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [calendlyScriptLoaded, setCalendlyScriptLoaded] = useState(false);
  const [widgetMethod, setWidgetMethod] = useState('iframe');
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

  // Fallback method to open popup widget
  const openCalendlyPopup = () => {
    if (window.Calendly) {
      console.log('Opening Calendly popup widget (fallback method)');
      setWidgetMethod('popup');
      window.Calendly.initPopupWidget({
        url: 'https://calendly.com/arynqis33/30min',
        prefill: {
          name: `${user.first_name} ${user.last_name}`,
          email: user.email,
        },
      });
    } else {
      console.error('Calendly is not available for fallback method.');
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

  const confirmLogout = () => {
    logout();
    navigate('/login');
    setShowLogoutModal(false);
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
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
      <div className="book-interview-success">
        <div className="success-card">
          <div className="success-header">
            <div className="success-icon">
              <i className="fas fa-check-circle"></i>
            </div>
            <h1>Interview Booked Successfully!</h1>
            <button className="logout-button" onClick={handleLogoutClick}>
              <span className="logout-icon">🚪</span>
              Logout
            </button>
          </div>
          <p>Your interview has been scheduled. Please check your email for confirmation details.</p>
          
          <div className="interview-details">
            <h2>Interview Details</h2>
            <div className="detail-item">
              <span className="detail-label">Date:</span>
              <span className="detail-value">
                {teacher.interview_time ? new Date(teacher.interview_time).toLocaleDateString('en-US', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                }) : 'Loading...'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Time:</span>
              <span className="detail-value">
                {teacher.interview_time ? new Date(teacher.interview_time).toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                }) : 'Loading...'} - {teacher.end_time ? new Date(teacher.end_time).toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                }) : teacher.interview_time ? new Date(new Date(teacher.interview_time).getTime() + 30 * 60 * 1000).toLocaleTimeString('en-US', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                }) : 'Loading...'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Status:</span>
              <span className="detail-value status-badge scheduled">Scheduled</span>
            </div>
          </div>
          
          <div className="calendar-preview">
            <h2>Calendar Preview</h2>
            <div className="mini-calendar">
              <div className="calendar-header">
                {teacher.interview_time ? new Date(teacher.interview_time).toLocaleDateString('en-US', { 
                  month: 'long', 
                  year: 'numeric' 
                }) : 'Loading...'}
              </div>
              <div className="calendar-body">
                <div className="calendar-weekdays">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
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
      </div>
    );
  }

  return (
    <div className="book-interview-container">
      <div className="book-interview">
        <div className="interview-header">
          <h1>Book Your Interview</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="interview-info">
          <h3>Join Our Teaching Team</h3>
          <p>Schedule an interview with our team to discuss your teaching experience and philosophy.</p>
          <p>After approval, you'll complete milestones to gain full access to our platform.</p>
        </div>
        
        <div className="interview-tips">
          <h2>Interview Tips</h2>
          <ul>
            <li>Research our organization and values</li>
            <li>Prepare examples of your teaching experience</li>
            <li>Be ready to discuss your teaching philosophy</li>
            <li>Have questions prepared about the role and our organization</li>
            <li>Dress professionally for the interview</li>
          </ul>
        </div>
        
        <div className="calendly-container" ref={calendlyContainerRef}>
          {calendlyScriptLoaded ? (
            <iframe
              src={`https://calendly.com/arynqis33/30min?embed_type=inline&embed_domain=localhost&name=${encodeURIComponent(`${user.first_name} ${user.last_name}`)}&email=${encodeURIComponent(user.email)}`}
              frameBorder="0"
              width="100%"
              height="700px"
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
        
        {autoSubmitting && (
          <div className="submit-overlay">
            <div className="submit-spinner"></div>
            <p>Processing your booking...</p>
          </div>
        )}
      </div>
      
      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="logout-modal">
          <div className="logout-modal-content">
            <h3>Confirm Logout</h3>
            <p>Are you sure you want to logout?</p>
            <div className="logout-modal-actions">
              <button className="cancel-logout" onClick={cancelLogout}>Cancel</button>
              <button className="confirm-logout" onClick={confirmLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookInterview;