import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/BookInterview.css';

const BookSecondInterview = () => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [eventUri, setEventUri] = useState('');
  const [fetchingStudent, setFetchingStudent] = useState(true);
  const [autoSubmitting, setAutoSubmitting] = useState(false);
  const [calendlyScriptLoaded, setCalendlyScriptLoaded] = useState(false);
  const [calendlyEventReceived, setCalendlyEventReceived] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const calendlyContainerRef = useRef(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const response = await api.get('/students/me');
        const studentData = response.data;
        
        console.log('Student data for second interview booking:', studentData);
        setStudent(studentData);
        
        // A student can access this page if they have completed their profile
        // and are in 'pending_approval' stage, OR if they are still in 'trial'.
        const canAccessPage = 
          (studentData.profile_completed && studentData.sign_up_status === 'pending_approval') ||
          studentData.sign_up_status === 'trial';

        if (!canAccessPage) {
          console.log(`Access denied. Profile completed: ${studentData.profile_completed}, Status: ${studentData.sign_up_status}`);
          navigate('/student/dashboard', { replace: true });
          return;
        }
        
        // Check if student has already completed a second interview
        if (studentData.second_interview_completed) {
          console.log('Second interview already completed, redirecting to dashboard');
          navigate('/student/dashboard', { replace: true });
          return;
        }
        
        // Check if a second interview is already scheduled
        if (studentData.has_scheduled_second_interview) {
          console.log('Second interview already scheduled, redirecting to dashboard');
          navigate('/student/dashboard', { replace: true });
          return;
        }
        
        console.log('Student can book second interview');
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
    // Check if script is already in document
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
    const handleCalendlyEvent = (e) => {
      // Enhanced event handling to work with iframe
      if (e.origin === "https://calendly.com" && e.data.event && e.data.event.indexOf('calendly') === 0) {
        console.log('Received Calendly event:', e.data);
        
        if (e.data.event === 'calendly.event_scheduled') {
          console.log('Second interview scheduled:', e.data.payload.event.uri);
          setEventUri(e.data.payload.event.uri);
          setBookingSuccess(true);
          setCalendlyEventReceived(true);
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
          console.log('Submitting second interview booking with URI:', eventUri);
          const response = await api.post('/students/interview', { 
            eventUri, 
            isSecondInterview: true 
          });
          
          console.log('Second interview booking response:', response.data);
          
          // Store that a second interview is scheduled
          localStorage.setItem('hasScheduledSecondInterview', 'true');
          
          // Refresh student data to get updated interview details
          const studentResponse = await api.get('/students/me');
          setStudent(studentResponse.data);
          
          // Reset states
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
          
          // Show success message
          alert('Second interview booked successfully! Please wait for admin approval.');
          
          // Navigate to interview details page instead of dashboard
          setTimeout(() => {
            navigate('/student/interview-details');
          }, 2000);
        } catch (err) {
          console.error('Error booking second interview:', err);
          console.error('Error response:', err.response?.data);
          alert('Error booking second interview: ' + (err.response?.data?.message || err.message));
          setBookingSuccess(false);
          setEventUri('');
          setAutoSubmitting(false);
        }
      }
    };

    autoSubmitBooking();
  }, [bookingSuccess, eventUri, autoSubmitting, navigate]);

  // Manual booking function as fallback
  const handleManualBooking = async () => {
    // Get the event URI from iframe URL if possible
    try {
      const iframe = document.querySelector('iframe[src*="calendly"]');
      if (iframe && iframe.contentWindow) {
        // Try to extract event information from iframe
        console.log('Attempting to extract event information from iframe');
      }
      
      // If we can't extract it, ask the user to provide it
      const eventUri = prompt('Please enter the event URI from your Calendly confirmation email:');
      if (eventUri) {
        setEventUri(eventUri);
        setBookingSuccess(true);
      }
    } catch (error) {
      console.error('Error with manual booking:', error);
      alert('Please refresh the page and try again, or contact support.');
    }
  };

  // Logout functions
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
        <h1>Second Interview Booked Successfully!</h1>
        <p>Your second interview has been scheduled. You will be redirected to your dashboard shortly.</p>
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
        <h1>Book Your Second Interview</h1>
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
        <h3>Second Interview</h3>
        <p>You're booking a second interview to finalize your account activation process.</p>
        <p>
          {student.sign_up_status === 'trial' 
            ? 'Your trial period is active. This interview will determine if you get full access to the system.'
            : 'You have completed your profile. This interview will finalize your account activation.'
          }
        </p>
        <div className="trial-status">
          <span className="status-label">Current Status:</span>
          <span className="status-value">
            {student.sign_up_status === 'trial' ? 'Trial' : 'Pending Approval'}
          </span>
          {student.trial_end_date && (
            <span className="trial-end-date">
              {student.sign_up_status === 'trial' 
                ? `Trial ends on: ${new Date(student.trial_end_date).toLocaleDateString()}`
                : 'Profile completed and pending approval'
              }
            </span>
          )}
        </div>
      </div>
      
      <div className="interview-tips">
        <h2>Second Interview Tips</h2>
        <ul>
          <li>Be prepared to discuss your experience during the trial period</li>
          <li>Share feedback on the platform and how it helped you</li>
          <li>Discuss your learning goals and how we can help achieve them</li>
          <li>Be ready to talk about any challenges you faced</li>
          <li>Dress professionally for the interview</li>
        </ul>
      </div>
      
      <div className="calendly-container" ref={calendlyContainerRef}>
        {calendlyScriptLoaded ? (
          <iframe
            src={getCalendlyUrl()}
            frameBorder="0"
            width="100%"
            height="700px"
            title="Book a Second Interview"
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
          <p>Processing your second interview booking...</p>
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

export default BookSecondInterview;