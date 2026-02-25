import React, { useEffect, useRef, useState } from 'react';
import api from '../../services/api';

const CalendlyWidget = ({ onBookingSuccess }) => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [widgetError, setWidgetError] = useState(null);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await api.get('/auth/me');
        setUserData(response.data.user);
      } catch (error) {
        console.error('Error fetching user data:', error);
        setWidgetError('Failed to load user information');
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  useEffect(() => {
    if (!userData) return;

    // Function to handle the Calendly event
    const isCalendlyEvent = (e) => {
      return e.data && e.data.event && e.data.event.indexOf('calendly') === 0;
    };

    // Listen for messages from the Calendly iframe
    const handleMessage = (e) => {
      try {
        if (isCalendlyEvent(e)) {
          // Check if the event is a scheduled event
          if (e.data.event === 'calendly.event_scheduled') {
            // e.data.payload.event.uri contains the event URI
            const eventUri = e.data.payload.event.uri;
            console.log('Calendly event scheduled:', eventUri);
            
            // Call the parent component's callback function
            if (onBookingSuccess) {
              onBookingSuccess(eventUri);
            }
          }
        }
      } catch (error) {
        console.error('Error handling Calendly message:', error);
      }
    };

    // Add the event listener
    window.addEventListener('message', handleMessage);

    // Cleanup function to remove the event listener when the component unmounts
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [userData, onBookingSuccess]);

  if (loading) {
    return (
      <div className="calendly-loading">
        <div className="loading-spinner"></div>
        <p>Loading booking calendar...</p>
      </div>
    );
  }

  if (widgetError) {
    return (
      <div className="calendly-error">
        <div className="error-icon">
          <i className="fas fa-exclamation-triangle"></i>
        </div>
        <h3>Booking Calendar Error</h3>
        <p>{widgetError}</p>
        <button 
          className="btn btn-primary" 
          onClick={() => window.location.reload()}
        >
          Refresh Page
        </button>
      </div>
    );
  }

  // Build the Calendly URL with pre-filled data
  const calendlyUrl = `https://calendly.com/arynqis33/30min?name=${encodeURIComponent(`${userData.first_name} ${userData.last_name}`)}&email=${encodeURIComponent(userData.email)}&a1=${encodeURIComponent(userData.first_name)}&a2=${encodeURIComponent(userData.last_name)}&a3=${encodeURIComponent(userData.email)}`;

  return (
    <div className="calendly-widget-container">
      <iframe 
        src={calendlyUrl}
        className="calendly-iframe"
        style={{ minWidth: '320px', height: '700px', border: 'none', width: '100%' }}
        title="Schedule an interview"
      />
    </div>
  );
};

export default CalendlyWidget;