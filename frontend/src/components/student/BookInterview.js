import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/BookInterview.css';

const BookInterview = () => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [eventUri, setEventUri] = useState('');
  const [fetchingStudent, setFetchingStudent] = useState(true);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [calendlyScriptLoaded, setCalendlyScriptLoaded] = useState(false);
  const [widgetMethod, setWidgetMethod] = useState('iframe');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  const calendlyContainerRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const response = await api.get('/students/me');
        const studentData = response.data;
        
        setStudent(studentData);
        
        // Check if student already has a first interview
        if (studentData.interview_status && studentData.interview_status !== 'pending') {
          // If first interview is already approved, check if trial has started
          if (studentData.trial_start_date) {
            // If trial has started, redirect to dashboard
            navigate('/student/dashboard', { replace: true });
            return;
          } else {
            // If interview approved but trial not started, wait
            setFetchingStudent(false);
            return;
          }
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

  // Fallback method to open the popup widget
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
      alert('The booking calendar is still loading. Please refresh the page or try again later.');
    }
  };

  // Effect to automatically submit when event is booked
  useEffect(() => {
    const autoSubmitBooking = async () => {
      if (bookingSuccess && eventUri && !autoSubmitting) {
        setAutoSubmitting(true);
        try {
          console.log('Submitting interview booking with URI:', eventUri);
          const response = await api.post('/students/interview', { 
            eventUri, 
            isSecondInterview: false 
          });
          
          console.log('Interview booking response:', response.data);
          
          // Refresh student data to get the updated interview details
          const studentResponse = await api.get('/students/me');
          setStudent(studentResponse.data);
          
          // Reset states
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
                  
          // Navigate to dashboard after a short delay
          setTimeout(() => {
            navigate('/student/dashboard');
          }, 2000);
        } catch (err) {
          console.error('Error booking interview:', err);
          console.error('Error response:', err.response?.data);
          alert('Error booking interview: ' + (err.response?.data?.message || err.message));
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
    console.log('Logout button clicked');
    setShowLogoutModal(true);
  };

  const confirmLogout = async (e) => {
    e.preventDefault();
    console.log('Confirming logout');
    try {
      // Attempt to call the logout function
      if (typeof logout === 'function') {
        await logout();
      } else {
        console.error('Logout function is not available');
      }
      // Navigate to login regardless of logout success
      navigate('/login');
      setShowLogoutModal(false);
    } catch (error) {
      console.error('Error during logout:', error);
      // Still navigate to login even if logout fails
      navigate('/login');
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = (e) => {
    e.preventDefault();
    console.log('Cancelling logout');
    setShowLogoutModal(false);
  };

  if (fetchingStudent) {
    return <div className="loading">Loading...</div>;
  }

  if (!student) {
    return <div className="error">Error loading student data</div>;
  }

  if (bookingSuccess) {
    return (
      <div className="book-interview">
        <h1>First Interview Booked Successfully!</h1>
        <p>Your first interview has been scheduled. You will be redirected to your dashboard shortly.</p>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  // Create the Calendly URL with user information pre-filled
  const getCalendlyUrl = () => {
    const baseUrl = 'https://calendly.com/arynqis33/30min';
    const params = new URLSearchParams({
      embed_type: 'inline',
      embed_domain: window.location.hostname,
      name: `${user.first_name} ${user.last_name}`,
      email: user.email,
    });
    
    return `${baseUrl}?${params.toString()}`;
  };

return (
  <div className="book-interview-container">
    <div className="book-interview">
      <div className="interview-header">
        <h1>Book Your First Interview</h1>
        <button 
          className="logout-button" 
          onClick={handleLogoutClick}
          type="button"
          style={{ 
            background: 'none', 
            border: 'none', 
            cursor: 'pointer',
            padding: '8px',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <span className="logout-icon">🚪</span>
          Logout
        </button>
      </div>
      
      <div className="interview-info">
        <h3>First Interview</h3>
        <p>This is your initial interview to join our platform.</p>
        <p>After approval, you'll get a 7-day trial period to explore our services.</p>
      </div>
      
      <div className="interview-tips">
        <h2>Interview Tips</h2>
        <ul>
          <li>Research our organization and values</li>
          <li>Prepare examples of your academic journey</li>
          <li>Be ready to discuss your learning style and preferences</li>
          <li>Have questions prepared about platform and how it works</li>
          <li>Dress professionally for interview</li>
        </ul>
      </div>
      
      <div className="calendly-container" ref={calendlyContainerRef}>
        {calendlyScriptLoaded ? (
          <iframe
            src={getCalendlyUrl()}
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
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div 
          style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '8px',
            maxWidth: '400px',
            width: '90%',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            textAlign: 'center'
          }}
        >
          <h3 style={{ marginBottom: '15px' }}>Confirm Logout</h3>
          <p style={{ marginBottom: '25px' }}>Are you sure you want to logout?</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
            <button 
              onClick={cancelLogout}
              style={{
                padding: '10px 20px',
                backgroundColor: '#e0e0e0',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              Cancel
            </button>
            <button 
              onClick={confirmLogout}
              style={{
                padding: '10px 20px',
                backgroundColor: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
};

export default BookInterview;