import React from 'react';
import { useNavigate } from 'react-router-dom';
import EducattaLogo from '../layout/EducattaLogo';
import '../styles/RegisterChoice.css';

const RegisterChoice = () => {
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    if (role === 'student') {
      navigate('/register?role=student');
    } else if (role === 'teacher') {
      navigate('/register?role=teacher');
    }
  };

  return (
    <div className="register-choice-container">
      <div className="register-choice-header">
        <div className="logo-container">
          <EducattaLogo size="large" />
        </div>
        <h1>Join Our Learning Community</h1>
        <p>Start your educational journey with Educatta</p>
      </div>

      <div className="register-choice-card">
        <div className="role-options">
          <div
            className="role-card student-card"
            onClick={() => handleRoleSelect('student')}
          >
            <div className="role-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
            <h2>Student</h2>
            <p>
              Access courses, track progress, and achieve your learning goals
            </p>
            <ul className="role-features">
              <li>Track your learning progress</li>
              <li>Earn certificates of completion</li>
              <li>Access course materials anytime</li>
            </ul>
            <button className="btn-student">
              Register as Student
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
          </div>

          <div
            className="role-card teacher-card"
            onClick={() => handleRoleSelect('teacher')}
          >
            <div className="role-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M8 22h8M18 5l-3-3-3 3-3-3-3 3"></path>
              </svg>
            </div>
            <h2>Educator</h2>
            <p>Create courses, teach students, and share your expertise</p>
            <ul className="role-features">
              <li>Create and publish courses</li>
              <li>Manage enrolled students</li>
              <li>Track student progress</li>
            </ul>
            <button className="btn-teacher">
              Register as Educator
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
          </div>
        </div>

        <div className="login-prompt">
          Already have an account? <a href="/login">Login here</a>
        </div>
      </div>

      <div className="register-choice-footer">
        <p>© 2023 Educatta. All rights reserved.</p>
        <div className="footer-links">
          <a href="/terms">Terms of Service</a>
          <a href="/privacy">Privacy Policy</a>
        </div>
      </div>
    </div>
  );
};

export default RegisterChoice;