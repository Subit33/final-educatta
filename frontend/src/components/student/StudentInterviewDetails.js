import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import '../styles/StudentInterviewDetails.css';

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
        
        console.log('Student data for interview details:', studentData);
        setStudent(studentData);
        
        // Check if student has a scheduled second interview
        if (!studentData.has_scheduled_second_interview) {
          console.log('No second interview scheduled, redirecting to dashboard');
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
      // If user logs out, clear the scheduled interview flag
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
      navigate('/login');
      setShowLogoutModal(false);
    } catch (error) {
      console.error('Error during logout:', error);
      navigate('/login');
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = (e) => {
    e.preventDefault();
    setShowLogoutModal(false);
  };

  if (loading) {
    return (
      <div className="modern-loading">
        <div className="loading-spinner"></div>
        <p>Loading your interview details...</p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="modern-error">
        <div className="error-card">
          <h2>Error</h2>
          <p>Unable to load your interview details.</p>
          <button onClick={() => navigate('/student/dashboard')} className="btn btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Format interview date and time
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

  // Generate calendar days
  const generateCalendarDays = () => {
    if (!interviewDate) return [];
    
    const year = interviewDate.getFullYear();
    const month = interviewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }
    
    // Add days of month
    for (let i = 1; i <= daysInMonth; i++) {
      const isInterviewDay = i === interviewDate.getDate();
      const isToday = new Date().getDate() === i && 
                    new Date().getMonth() === month && 
                    new Date().getFullYear() === year;
      
      days.push(
        <div 
          key={`day-${i}`} 
          className={`calendar-day ${isInterviewDay ? 'interview-day' : ''} ${isToday ? 'today' : ''}`}
        >
          {i}
        </div>
      );
    }
    
    return days;
  };

  return (
    <div className="interview-details-container">
      <div className="interview-details-header">
        <h1 className="page-title">Interview Details</h1>
        <button 
          className="logout-button" 
          onClick={handleLogoutClick}
          type="button"
        >
          <span className="logout-icon">🚪</span>
          Logout
        </button>
      </div>
      
      <div className="interview-details-content">
        <div className="interview-card">
          <div className="card-header">
            <div className="card-title">
              <h2>Second Interview</h2>
              <div className="status-badge scheduled">Scheduled</div>
            </div>
          </div>
          
          <div className="card-content">
            <div className="info-grid">
              <div className="info-item">
                <div className="info-icon">
                  <i className="far fa-calendar"></i>
                </div>
                <div className="info-text">
                  <div className="info-label">Date</div>
                  <div className="info-value">{formattedDate}</div>
                </div>
              </div>
              
              <div className="info-item">
                <div className="info-icon">
                  <i className="far fa-clock"></i>
                </div>
                <div className="info-text">
                  <div className="info-label">Time</div>
                  <div className="info-value">{formattedTime}</div>
                </div>
              </div>
              
              <div className="info-item">
                <div className="info-icon">
                  <i className="far fa-user"></i>
                </div>
                <div className="info-text">
                  <div className="info-label">Interview Type</div>
                  <div className="info-value">Second Interview</div>
                </div>
              </div>
              
              <div className="info-item">
                <div className="info-icon">
                  <i className="far fa-check-circle"></i>
                </div>
                <div className="info-text">
                  <div className="info-label">Status</div>
                  <div className="info-value scheduled">Scheduled</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="calendar-card">
          <div className="card-header">
            <h2>Calendar</h2>
          </div>
          
          <div className="card-content">
            <div className="calendar-container">
              <div className="calendar-header">
                <h3>{interviewDate ? interviewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Month Year'}</h3>
              </div>
              
              <div className="calendar-body">
                <div className="calendar-weekdays">
                  <div>Sun</div>
                  <div>Mon</div>
                  <div>Tue</div>
                  <div>Wed</div>
                  <div>Thu</div>
                  <div>Fri</div>
                  <div>Sat</div>
                </div>
                
                <div className="calendar-days">
                  {generateCalendarDays()}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="tips-card">
          <div className="card-header">
            <h2>Interview Tips</h2>
          </div>
          
          <div className="card-content">
            <ul className="tips-list">
              <li>Be prepared to discuss your experience during the trial period</li>
              <li>Share feedback on the platform and how it helped you</li>
              <li>Discuss your learning goals and how we can help achieve them</li>
              <li>Be ready to talk about any challenges you faced</li>
              <li>Dress professionally for the interview</li>
            </ul>
          </div>
        </div>
        
        <div className="expectation-card">
          <div className="card-header">
            <h2>What to Expect</h2>
          </div>
          
          <div className="card-content">
            <p>After this interview, our admin team will review your performance and make a final decision on your account activation.</p>
            <p>You will receive an email notification once a decision has been made.</p>
          </div>
        </div>
      </div>
      
      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Confirm Logout</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to logout?</p>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={cancelLogout}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentInterviewDetails;