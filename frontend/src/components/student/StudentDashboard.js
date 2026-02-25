import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from './Sidebar';
import api from '../../services/api';
import '../styles/StudentDashboard.css';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [activeSection, setActiveSection] = useState('home');
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [trialDaysLeft, setTrialDaysLeft] = useState(0);
  const [trialHoursLeft, setTrialHoursLeft] = useState(0);
  const [trialMinutesLeft, setTrialMinutesLeft] = useState(0);
  const [trialSecondsLeft, setTrialSecondsLeft] = useState(0);

  useEffect(() => {
    if (student && student.sign_up_status) {
      // Store student status in localStorage for sidebar access
      localStorage.setItem('studentStatus', student.sign_up_status);
      
      // Store profile completion status
      localStorage.setItem('profileCompleted', student.profile_completed ? 'true' : 'false');
    }
  }, [student]);

  useEffect(() => {
    const handleStorageChange = (e) => {
      // If user logs out, clear the stored status
      if (e.key === 'logout') {
        localStorage.removeItem('studentStatus');
        localStorage.removeItem('profileCompleted');
        localStorage.removeItem('hasScheduledSecondInterview');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const response = await api.get('/students/me');
        const studentData = response.data;
        
        setStudent(studentData);
        
        // Check if trial has expired and update status locally if so
        if (studentData.sign_up_status === 'trial' && studentData.trial_end_date) {
          const trialEndDate = new Date(studentData.trial_end_date);
          const today = new Date();
          if (today > trialEndDate) {
            setStudent(prev => ({ ...prev, sign_up_status: 'trial_expired' }));
          } else {
            // Set trial timer only if trial is active
            updateTrialTimer(studentData.trial_end_date);
          }
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching student data:', error);
        setError(error.message);
        navigate('/login');
      }
    };

    fetchStudentData();

    // Set active section based on hash
    const hash = window.location.hash.substring(1);
    if (hash) {
      setActiveSection(hash);
    }
  }, [navigate]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (student && student.sign_up_status === 'trial' && student.trial_end_date) {
        updateTrialTimer(student.trial_end_date);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [student?.sign_up_status, student?.trial_end_date]);

  const updateTrialTimer = (trialEndDate) => {
    const now = new Date();
    const end = new Date(trialEndDate);
    const diff = end - now;

    if (diff > 0) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTrialDaysLeft(days);
      setTrialHoursLeft(hours);
      setTrialMinutesLeft(minutes);
      setTrialSecondsLeft(seconds);
    } else {
      setTrialDaysLeft(0);
      setTrialHoursLeft(0);
      setTrialMinutesLeft(0);
      setTrialSecondsLeft(0);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formatTimeUnit = (value, unit) => {
    return value.toString().padStart(2, '0') + unit;
  };

const renderActionBanner = () => {
  if (!student) return null;

  const { 
    sign_up_status, 
    profile_completed, 
    second_interview_completed,
    has_scheduled_second_interview,
    interview_time,
    is_second_interview
  } = student;

  // Case 1: Student has a scheduled second interview
  if (has_scheduled_second_interview && interview_time && is_second_interview) {
    return (
      <div className="trial-banner info">
        <div className="trial-info">
          <span className="trial-text">Second Interview Scheduled</span>
          <span className="trial-countdown">
            Date: {new Date(interview_time).toLocaleDateString()} at {new Date(interview_time).toLocaleTimeString()}
          </span>
        </div>
        <div className="trial-actions">
          <button 
            className="info-button" 
            onClick={() => navigate('/student/interview-details')}
          >
            View Interview Details
          </button>
        </div>
      </div>
    );
  }

  // Case 2: Student is in trial period
  if (sign_up_status === 'trial') {
    return (
      <div className={`trial-banner ${trialDaysLeft <= 2 ? 'warning' : ''}`}>
        <div className="trial-info">
          <span className="trial-text">Your trial period</span>
          <div className="trial-timer">
            {trialDaysLeft > 0 && (
              <React.Fragment>
                <span className="time-value">{formatTimeUnit(trialDaysLeft, 'd')}</span>
                <span className="time-label">Days</span>
              </React.Fragment>
            )}
            {trialHoursLeft > 0 && (
              <React.Fragment>
                <span className="time-value">{formatTimeUnit(trialHoursLeft, 'h')}</span>
                <span className="time-label">Hours</span>
              </React.Fragment>
            )}
            {trialMinutesLeft > 0 && (
              <React.Fragment>
                <span className="time-value">{formatTimeUnit(trialMinutesLeft, 'm')}</span>
                <span className="time-label">Min</span>
              </React.Fragment>
            )}
            <React.Fragment>
              <span className="time-value">{formatTimeUnit(trialSecondsLeft, 's')}</span>
              <span className="time-label">Sec</span>
            </React.Fragment>
          </div>
        </div>
        <div className="trial-actions">
          {/* Show correct button based on profile completion and second interview status */}
          {profile_completed && !has_scheduled_second_interview && !second_interview_completed ? (
            <button className="upgrade-button" onClick={() => navigate('/student/book-second-interview')}>
              Book Second Interview
            </button>
          ) : !profile_completed ? (
            <button className="upgrade-button" onClick={() => navigate('/student/complete-profile')}>
              Complete Profile
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  // Case 3: Student has completed profile and is waiting for approval
  if (sign_up_status === 'pending_approval') {
    return (
      <div className="trial-banner warning">
        <div className="trial-info">
          <span className="trial-text">Profile completed</span>
          <span className="trial-countdown">Waiting for final approval</span>
        </div>
        <div className="trial-actions">
          {has_scheduled_second_interview ? (
            <button 
              className="info-button" 
              onClick={() => navigate('/student/interview-details')}
            >
              View Interview Details
            </button>
          ) : !second_interview_completed && (
            <button className="upgrade-button" onClick={() => navigate('/student/book-second-interview')}>
              Book Second Interview
            </button>
          )}
        </div>
      </div>
    );
  }

  // Case 4: Trial has expired
  if (sign_up_status === 'trial_expired') {
    return (
      <div className="trial-banner warning">
        <div className="trial-info">
          <span className="trial-text">Your trial has expired</span>
          <span className="trial-countdown">
            {profile_completed ? 'Book your final interview to reactivate your account' : 'Please complete your profile to continue'}
          </span>
        </div>
        <div className="trial-actions">
          {/* Show correct button based on profile completion and second interview status */}
          {profile_completed && !has_scheduled_second_interview && !second_interview_completed ? (
            <button className="upgrade-button" onClick={() => navigate('/student/book-second-interview')}>
              Book Second Interview
            </button>
          ) : (
            <button className="upgrade-button" onClick={() => navigate('/student/complete-profile')}>
              Complete Profile
            </button>
          )}
        </div>
      </div>
    );
  }
  
  // Case 5: Student is fully active. No banner needed.
  if (sign_up_status === 'active' || sign_up_status === 'paid') {
    return null;
  }

  // Fallback for any other status (e.g., 'pending', 'interview_scheduled')
  // These states are handled by routing, so no banner is needed.
  return null;
};

  const renderHomeSection = () => (
    <React.Fragment>
      <div className="dashboard-section">
        <h2 className="section-title">Home</h2>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Next Lesson</h3>
              <span className="card-time">Today, 3:00 PM</span>
            </div>
            <div className="card-content">
              <p>Mathematics - Algebra II</p>
              <p>With: Mrs. Johnson</p>
            </div>
            <button className="card-button">Join Lesson</button>
          </div>
          
          <div className="card">
            <div className="card-header">
              <h3>Action Items</h3>
            </div>
            <div className="card-content">
              <div className="action-item">
                <div className="action-icon">📝</div>
                <div className="action-details">
                  <p>Complete Physics homework</p>
                  <span className="action-deadline">Due tomorrow</span>
                </div>
              </div>
              <div className="action-item">
                <div className="action-icon">💬</div>
                <div className="action-details">
                  <p>New message from Mr. Smith</p>
                  <span className="action-time">2 hours ago</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Current Averages</h3>
            </div>
            <div className="card-content">
              <div className="average-item">
                <div className="average-label">School Average</div>
                <div className="average-value">78%</div>
              </div>
              <div className="average-item">
                <div className="average-label">Educatta Average</div>
                <div className="average-value">85%</div>
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-header">
              <h3>Recent Tests</h3>
            </div>
            <div className="card-content">
              <div className="chart-placeholder">
                <div className="chart-bar" style={{ height: '70%' }}></div>
                <div className="chart-bar" style={{ height: '85%' }}></div>
                <div className="chart-bar" style={{ height: '60%' }}></div>
                <div className="chart-bar" style={{ height: '90%' }}></div>
                <div className="chart-bar" style={{ height: '75%' }}></div>
                <div className="chart-bar" style={{ height: '60%' }}></div>
                <div className="chart-bar" style={{ height: '90%' }}></div>
              </div>
              <div className="chart-labels">
                <span>Math</span>
                <span>Science</span>
                <span>English</span>
                <span>History</span>
                <span>Geography</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="card-header">
            <h3>Achievements</h3>
          </div>
          <div className="card-content">
            <div className="badges">
              <div className="badge">
                <div className="badge-icon">🏆</div>
                <div className="badge-name">Top Performer</div>
              </div>
              <div className="badge">
                <div className="badge-icon">⭐</div>
                <div className="badge-name">Perfect Attendance</div>
              </div>
              <div className="badge">
                <div className="badge-icon">📚</div>
                <div className="badge-name">Bookworm</div>
              </div>
              <div className="badge">
                <div className="badge-icon">🎯</div>
                <div className="badge-name">Goal Achiever</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );

  const renderLearningSection = () => (
    <React.Fragment>
      <div className="dashboard-section">
        <h2 className="section-title">Learning Management</h2>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>My Classes</h3>
            </div>
            <div className="card-content">
              <div className="class-item">
                <div className="class-name">Mathematics - Algebra II</div>
                <div className="class-teacher">Mrs. Johnson</div>
                <div className="class-homework">Homework: Chapter 5 exercises</div>
                <div className="class-schedule">Mon, Wed, Fri - 3:00 PM</div>
              </div>
              <div className="class-item">
                <div className="class-name">Physics</div>
                <div className="class-teacher">Mr. Smith</div>
                <div className="class-homework">Homework: Lab report</div>
                <div className="class-schedule">Tue, Thu - 1:00 PM</div>
              </div>
              <div className="class-item">
                <div className="class-name">English Literature</div>
                <div className="class-teacher">Ms. Williams</div>
                <div className="class-homework">Homework: Essay on Shakespeare</div>
                <div className="class-schedule">Mon, Wed, Fri - 10:00 AM</div>
              </div>
            </div>
            <button className="card-button">View All Classes</button>
          </div>
          
          <div className="card">
            <div className="card-header">
              <h3>My Roadmap</h3>
            </div>
            <div className="card-content">
              <div className="roadmap-item">
                <div className="roadmap-date">Oct 15, 2023</div>
                <div className="roadmap-event">School Math Test</div>
              </div>
              <div className="roadmap-item">
                <div className="roadmap-date">Oct 20, 2023</div>
                <div className="roadmap-event">Educatta Physics Test</div>
              </div>
              <div className="roadmap-item">
                <div className="roadmap-date">Nov 5, 2023</div>
                <div className="roadmap-event">School English Exam</div>
              </div>
              <div className="roadmap-item">
                <div className="roadmap-date">Nov 10, 2023</div>
                <div className="roadmap-event">Educatta Math Test</div>
              </div>
            </div>
            <button className="card-button">View Calendar</button>
          </div>
        </div>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>School Curriculum</h3>
            </div>
            <div className="card-content">
              <div className="curriculum-item">
                <div className="curriculum-subject">Mathematics</div>
                <div className="curriculum-progress">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: '65%' }}></div>
                  </div>
                  <span>65%</span>
                </div>
              </div>
              <div className="curriculum-item">
                <div className="curriculum-subject">Physics</div>
                <div className="curriculum-progress">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: '45%' }}></div>
                  </div>
                  <span>45%</span>
                </div>
              </div>
              <div className="curriculum-item">
                <div className="curriculum-subject">English Literature</div>
                <div className="curriculum-progress">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: '80%' }}></div>
                  </div>
                  <span>80%</span>
                </div>
              </div>
            </div>
            <button className="card-button">View Full Curriculum</button>
          </div>
          
          <div className="card">
            <div className="card-header">
              <h3>Request Box</h3>
            </div>
            <div className="card-content">
              <div className="request-form">
                <textarea 
                  placeholder="Type your request to teacher here..." 
                  rows={4}
                ></textarea>
                <button className="card-button">Submit Request</button>
              </div>
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="card-header">
            <h3>Student Community</h3>
          </div>
          <div className="card-content">
            <div className="community-posts">
              <div className="community-post">
                <div className="post-header">
                  <div className="post-avatar">AS</div>
                  <div className="post-info">
                    <div className="post-author">Alex Smith</div>
                    <div className="post-time">2 hours ago</div>
                  </div>
                </div>
                <div className="post-content">
                  <p>Does anyone have notes from yesterday's Physics class? I missed it due to illness.</p>
                </div>
                <div className="post-actions">
                  <button>Like</button>
                  <button>Comment</button>
                </div>
              </div>
              <div className="community-post">
                <div className="post-header">
                  <div className="post-avatar">MJ</div>
                  <div className="post-info">
                    <div className="post-author">Maria Johnson</div>
                    <div className="post-time">5 hours ago</div>
                  </div>
                </div>
                <div className="post-content">
                  <p>Looking for study partners for upcoming Math test. Anyone interested?</p>
                </div>
                <div className="post-actions">
                  <button>Like</button>
                  <button>Comment</button>
                </div>
              </div>
            </div>
            <button className="card-button">View All Posts</button>
          </div>
        </div>
      </div>
    </React.Fragment>
  );

  const renderTutoringSection = () => (
    <React.Fragment>
      <div className="dashboard-section">
        <h2 className="section-title">Tutoring Data</h2>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Performance Statistics</h3>
            </div>
            <div className="card-content">
              <div className="stat-item">
                <div className="stat-label">Overall Improvement</div>
                <div className="stat-value">+24%</div>
                <div className="stat-chart">
                  <div className="stat-line" style={{ width: '100%', background: 'linear-gradient(to right, #7FEA22, #112966)' }}></div>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Homework Completion</div>
                <div className="stat-value">92%</div>
                <div className="stat-chart">
                  <div className="stat-line" style={{ width: '92%', backgroundColor: '#7FEA22' }}></div>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Attendance Rate</div>
                <div className="stat-value">96%</div>
                <div className="stat-chart">
                  <div className="stat-line" style={{ width: '96%', backgroundColor: '#7FEA22' }}></div>
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Class Participation</div>
                <div className="stat-value">88%</div>
                <div className="stat-chart">
                  <div className="stat-line" style={{ width: '88%', backgroundColor: '#7FEA22' }}></div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-header">
              <h3>Subject Performance</h3>
            </div>
            <div className="card-content">
              <div className="subject-performance">
                <div className="subject-item">
                  <div className="subject-name">Mathematics</div>
                  <div className="subject-grade">B+</div>
                  <div className="subject-progress">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: '85%' }}></div>
                    </div>
                  </div>
                </div>
                <div className="subject-item">
                  <div className="subject-name">Physics</div>
                  <div className="subject-grade">A-</div>
                  <div className="subject-progress">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: '90%' }}></div>
                    </div>
                  </div>
                </div>
                <div className="subject-item">
                  <div className="subject-name">English</div>
                  <div className="subject-grade">B</div>
                  <div className="subject-progress">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: '80%' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-header">
              <h3>Progress Over Time</h3>
            </div>
            <div className="card-content">
              <div className="progress-chart">
                <div className="chart-container">
                  <div className="chart-y-axis">
                    <span>100%</span>
                    <span>75%</span>
                    <span>50%</span>
                    <span>25%</span>
                    <span>0%</span>
                  </div>
                  <div className="chart-x-axis">
                    <span>Jan</span>
                    <span>Feb</span>
                    <span>Mar</span>
                    <span>Apr</span>
                    <span>May</span>
                    <span>Jun</span>
                  </div>
                  <div className="chart-line">
                    <div className="line-point" style={{ bottom: '30%' }}></div>
                    <div className="line-point" style={{ bottom: '45%' }}></div>
                    <div className="line-point" style={{ bottom: '60%' }}></div>
                    <div className="line-point" style={{ bottom: '75%' }}></div>
                    <div className="line-point" style={{ bottom: '92%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );

  const renderAccountSection = () => (
    <React.Fragment>
      <div className="dashboard-section">
        <h2 className="section-title">Account Information</h2>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Profile Information</h3>
            </div>
            <div className="card-content">
              <div className="profile-info">
                <div className="profile-avatar">
                  <div className="avatar-placeholder">JS</div>
                </div>
                <div className="profile-details">
                  <div className="profile-name">John Student</div>
                  <div className="profile-email">john.student@example.com</div>
                  <div className="profile-school">Westfield High School</div>
                </div>
              </div>
              <div className="profile-actions">
                <button className="card-button">Edit Profile</button>
              </div>
            </div>
          </div>
          
          <div className="card">
            <div className="card-header">
              <h3>Achievements & Rewards</h3>
            </div>
            <div className="card-content">
              <div className="achievements">
                <div className="badge">
                  <div className="badge-icon">🏆</div>
                  <div className="badge-name">Top Performer</div>
                </div>
                <div className="badge-details">
                  <div className="achievement-desc">Scored 95%+ in all math tests</div>
                </div>
                <div className="badge">
                  <div className="badge-icon">⭐</div>
                  <div className="badge-name">Perfect Attendance</div>
                </div>
                <div className="badge">
                  <div className="badge-icon">📚</div>
                  <div className="badge-name">Bookworm</div>
                </div>
                <div className="badge">
                  <div className="badge-icon">🎯</div>
                  <div className="badge-name">Goal Achiever</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Referral Program</h3>
            </div>
            <div className="card-content">
              <div className="referral-info">
                <p>Invite friends to join EduCatta and earn rewards!</p>
                <div className="referral-link">
                  <input type="text" value="https://educatta.com/ref/johnstudent  " readOnly />
                  <button className="card-button">Copy</button>
                </div>
                <div className="referral-stats">
                  <div className="stat">
                    <div className="stat-value">3</div>
                    <div className="stat-label">Friends Referred</div>
                  </div>
                  <div className="stat">
                    <div className="stat-value">$30</div>
                    <div className="stat-label">Rewards Earned</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Payment Details</h3>
            </div>
            <div className="card-content">
              <div className="payment-info">
                <div className="payment-method">
                  <div className="payment-icon">💳</div>
                  <div className="payment-details">
                    <div className="payment-type">Credit Card</div>
                    <div className="payment-number">**** **** **** 1234</div>
                  </div>
                </div>
                <div className="payment-plan">
                  <div className="plan-name">Premium Plan</div>
                  <div className="plan-price">$49.99/month</div>
                </div>
              </div>
              <div className="payment-actions">
                <button className="card-button">Update Payment</button>
              </div>
            </div>
          </div>
        </div>
        
        <div className="dashboard-cards">
          <div className="card">
            <div className="card-header">
              <h3>Help & Support</h3>
            </div>
            <div className="card-content">
              <div className="help-options">
                <div className="help-option">
                  <div className="help-icon">❓</div>
                  <div className="help-title">FAQs</div>
                  <div className="help-desc">Find answers to common questions</div>
                </div>
                <div className="help-option">
                  <div className="help-icon">💬</div>
                  <div className="help-title">Live Chat</div>
                  <div className="help-desc">Chat with our support team</div>
                </div>
                <div className="help-option">
                  <div className="help-icon">📧</div>
                  <div className="help-title">Email Support</div>
                  <div className="help-desc">Send us a message</div>
                </div>
                <div className="help-option">
                  <div className="help-icon">📞</div>
                  <div className="help-title">Call Us</div>
                  <div className="help-desc">1-800-EDUCATTA</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </React.Fragment>
  );

  const renderActiveSection = () => {
    switch (activeSection) {
      case 'home':
        return renderHomeSection();
      case 'learning':
        return renderLearningSection();
      case 'tutoring':
        return renderTutoringSection();
      case 'account':
        return renderAccountSection();
      default:
        return renderHomeSection();
    }
  };

  if (loading) {
    return (
      <div className="student-dashboard">
        <Sidebar />
        <div className="dashboard-content">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading your dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="student-dashboard">
        <Sidebar />
        <div className="dashboard-content">
          <div className="error-container">
            <h2>Error</h2>
            <p>{error}</p>
            <button onClick={() => navigate('/login')}>Go to Login</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="student-dashboard">
      <Sidebar />
      <div className="dashboard-content">
        <div className="dashboard-header">
          <h1>Student Dashboard</h1>
          <div className="header-actions">
            <div className="notification-icon">
              <span>🔔</span>
              <span className="notification-badge">3</span>
            </div>
            <div className="user-menu">
              <div className="user-avatar">JS</div>
            </div>
          </div>
        </div>
        
        {/* Use the new consolidated banner function here */}
        {renderActionBanner()}
      {!renderActionBanner() && (
        <div className="dashboard-section">
          <h2 className="section-title">Welcome to EduCatta</h2>
          
          <div className="dashboard-cards">
            <div className="card">
              <div className="card-header">
                <h3>Getting Started</h3>
              </div>
              <div className="card-content">
                <p>Welcome to your student dashboard! Here you can manage your learning journey.</p>
                <div className="getting-started-actions">
                  {student.sign_up_status === 'pending' && (
                    <button 
                      className="card-button" 
                      onClick={() => navigate('/student/book-interview')}
                    >
                      Book Your First Interview
                    </button>
                  )}
                  {student.sign_up_status === 'active' && (
                    <button 
                      className="card-button" 
                      onClick={() => navigate('/student/learning')}
                    >
                      Start Learning
                    </button>
                  )}
                </div>
              </div>
            </div>
            
            <div className="card">
              <div className="card-header">
                <h3>Quick Links</h3>
              </div>
              <div className="card-content">
                <div className="quick-links">
                  {student.sign_up_status === 'active' && (
                    <>
                      <a href="/student/learning" className="quick-link">
                        <span className="quick-link-icon">📚</span>
                        <span className="quick-link-text">Learning Management</span>
                      </a>
                      <a href="/student/tutoring" className="quick-link">
                        <span className="quick-link-icon">📊</span>
                        <span className="quick-link-text">Tutoring Data</span>
                      </a>
                    </>
                  )}
                  {student.sign_up_status === 'pending' && (
                    <a href="/student/book-interview" className="quick-link">
                      <span className="quick-link-icon">🗓️</span>
                      <span className="quick-link-text">Book Interview</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {renderActiveSection()}

      </div>
    </div>
  );
};

export default StudentDashboard;