import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import '../styles/TeacherDashboard.css';

const TeacherDashboard = () => {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();

  // Define all handlers at the top to avoid "used before defined" warnings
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

  const handleBookInterview = () => {
    navigate('/teacher/book-interview');
  };

  const handleMilestones = () => {
    navigate('/teacher/milestones');
  };

  useEffect(() => {
    fetchTeacherData();
  }, []);

  // Update fetchTeacherData function with debug logging
  const fetchTeacherData = async () => {
    try {
      const response = await api.get('/teachers/me');
      setTeacher(response.data);
      
      // Store the application status in localStorage for use in routing
      const teacherStatus = response.data.application_status || 'pending';
      localStorage.setItem('teacherStatus', teacherStatus);
      
      // Add debug logging
      console.log('Teacher data:', response.data);
      console.log('Application status:', teacherStatus);
      console.log('Interview completed:', response.data.interview_completed);
      console.log('Milestones completed:', response.data.milestones_completed);
    } catch (error) {
      console.error('Error fetching teacher data:', error);
      setError('Failed to load teacher data');
    } finally {
      setLoading(false);
    }
  };

  // Add a loading state check at the beginning of the component
  if (loading) {
    return <LoadingSpinner />;
  }

  // Add an error state check
  if (error) {
    return (
      <div className="teacher-dashboard">
        <div className="dashboard-header">
          <h1>Teacher Dashboard</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card error">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={fetchTeacherData}>Try Again</button>
        </div>
      </div>
    );
  }

  // Get the application status, default to 'pending' if it's undefined
  const applicationStatus = teacher?.application_status || 'pending';

  // Get the interview scheduled status, default to false if it's undefined
  const interviewScheduled = teacher?.interview_scheduled || false;

  // Get the interview completed status, default to false if it's undefined
  const interviewCompleted = teacher?.interview_completed || false;

  // Get the milestones completed count, default to 0 if it's undefined
  const milestonesCompleted = teacher?.milestones_completed || 0;

  // Get the total milestones count from the profile payload
  const totalMilestones = teacher?.milestones?.length || 0;
  
  // Calculate milestone progress percentage
  const progressPercentage = totalMilestones > 0
    ? Math.round((milestonesCompleted / totalMilestones) * 100)
    : 0;

  // Show interview tips page for pending teachers
  if (applicationStatus === 'pending') {
    return (
      <div className="teacher-dashboard pending-status">
        <div className="dashboard-header">
          <h1>Teacher Application Status</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card pending-card">
          <span className="status-eyebrow">Application Update</span>
          <h2>Your Application is Under Review</h2>
          <p className="status-lead">Thank you for your interest in joining our team. Your application is currently being reviewed by our admin team.</p>
          <p>You will receive an email notification once a decision has been made.</p>
          
          <div className="interview-tips pending-tips">
            <h3>Interview Tips</h3>
            <ul>
              <li>Research our organization and values</li>
              <li>Prepare examples of your teaching experience</li>
              <li>Be ready to discuss your teaching philosophy</li>
              <li>Have questions prepared about the role</li>
              <li>Dress professionally for the interview</li>
            </ul>
          </div>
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
  }

  // Show interview booking page for approved teachers
  if (applicationStatus === 'approved' && !interviewScheduled) {
    return (
      <div className="teacher-dashboard approved-status">
        <div className="dashboard-header">
          <h1>Schedule Your Interview</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card approved-card">
          <h2>Congratulations! Your Application Has Been Approved</h2>
          <p>The next step is to schedule an interview with our team.</p>
          <button onClick={handleBookInterview} className="primary-button">
            Book Interview
          </button>
          
          <div className="interview-tips">
            <h3>Interview Tips</h3>
            <ul>
              <li>Research our organization and values</li>
              <li>Prepare examples of your teaching experience</li>
              <li>Be ready to discuss your teaching philosophy</li>
              <li>Have questions prepared about the role</li>
              <li>Dress professionally for the interview</li>
            </ul>
          </div>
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
  }

  // Show interview scheduled page for teachers with scheduled interviews
  if (interviewScheduled && !interviewCompleted) {
    return (
      <div className="teacher-dashboard">
        <div className="dashboard-header">
          <h1>Interview Scheduled</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card">
          <h2>Your Interview is Scheduled</h2>
          <p>Date: {teacher.interview_time ? new Date(teacher.interview_time).toLocaleDateString() : 'N/A'}</p>
          <p>Time: {teacher.interview_time ? new Date(teacher.interview_time).toLocaleTimeString() : 'N/A'}</p>
          <p>You will receive a calendar invitation with interview details.</p>
          
          <div className="interview-tips">
            <h3>Interview Tips</h3>
            <ul>
              <li>Research our organization and values</li>
              <li>Prepare examples of your teaching experience</li>
              <li>Be ready to discuss your teaching philosophy</li>
              <li>Have questions prepared about the role</li>
              <li>Dress professionally for the interview</li>
            </ul>
          </div>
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
  }

  // Show milestones page for interview completed teachers
  if (interviewCompleted && applicationStatus !== 'active') {
    return (
      <div className="teacher-dashboard">
        <div className="dashboard-header">
          <h1>Complete Your Milestones</h1>
          <button className="logout-button" onClick={handleLogoutClick}>
            <span className="logout-icon">🚪</span>
            Logout
          </button>
        </div>
        
        <div className="status-card">
          <h2>Congratulations! Your Interview Was Successful</h2>
          <p>The next step is to complete the following milestones to gain full access to the system.</p>
        
        <div className="milestone-progress">
          <span className="current">Progress: {milestonesCompleted}/{totalMilestones} milestones completed</span>
          <span className="total">{progressPercentage}%</span>
        </div>
        
        <div className="progress-container">
          <div className="progress-bar" style={{ width: `${progressPercentage}%` }}></div>
        </div>
        
        <button onClick={handleMilestones} className="primary-button">
          View Milestones
        </button>
        
        <div className="interview-tips">
          <h3>Next Steps</h3>
          <ul>
            <li>Complete all required training modules</li>
            <li>Submit necessary documents for verification</li>
            <li>Pass the subject knowledge assessment quiz</li>
            <li>Complete your profile with all required information</li>
          </ul>
        </div>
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
}

// Show full dashboard for active teachers
if (applicationStatus === 'active' || milestonesCompleted === totalMilestones) {
  return (
    <div className="teacher-dashboard">
      <div className="dashboard-header">
        <h1>Welcome, {teacher?.first_name}!</h1>
        <button className="logout-button" onClick={handleLogoutClick}>
          <span className="logout-icon">🚪</span>
          Logout
        </button>
      </div>
      
      <div className="dashboard-cards">
        <div className="card" onClick={() => navigate('/teacher/courses')}>
          <h3>My Courses</h3>
          <p>View and manage your courses</p>
          <button>View Courses</button>
        </div>
        <div className="card" onClick={() => navigate('/teacher/students')}>
          <h3>Students</h3>
          <p>View your enrolled students</p>
          <button>View Students</button>
        </div>
        <div className="card" onClick={() => navigate('/teacher/assignments')}>
          <h3>Assignments</h3>
          <p>Manage assignments and grading</p>
          <button>View Assignments</button>
        </div>
        <div className="card" onClick={() => navigate('/teacher/schedule')}>
          <h3>Schedule</h3>
          <p>View your teaching schedule</p>
          <button>View Schedule</button>
        </div>
        <div className="card" onClick={() => navigate('/teacher/resources')}>
          <h3>Resources</h3>
          <p>Access teaching resources</p>
          <button>View Resources</button>
        </div>
        <div className="card" onClick={() => navigate('/teacher/reports')}>
          <h3>Reports</h3>
          <p>View performance reports</p>
          <button>View Reports</button>
        </div>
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
}

// Handle rejected status
if (applicationStatus === 'rejected') {
  return (
    <div className="teacher-dashboard">
      <div className="dashboard-header">
        <h1>Application Status</h1>
        <button className="logout-button" onClick={handleLogoutClick}>
          <span className="logout-icon">🚪</span>
          Logout
        </button>
      </div>
      
      <div className="status-card rejected">
        <h2>Application Not Approved</h2>
        <p>We're sorry, but your application was not approved at this time.</p>
        <p>Thank you for your interest in joining our team.</p>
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
}

// Default case for any other status
return (
  <div className="teacher-dashboard">
    <div className="dashboard-header">
      <h1>Teacher Dashboard</h1>
      <button className="logout-button" onClick={handleLogoutClick}>
        <span className="logout-icon">🚪</span>
        Logout
      </button>
    </div>
    
    <div className="status-card">
      <h2>Account Status</h2>
      <p>Your account status: {applicationStatus}</p>
      <p>If you believe this is an error, please contact support.</p>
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

export default TeacherDashboard;