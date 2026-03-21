import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import EducattaLogo from '../layout/EducattaLogo';
import '../styles/RegisterChoice.css';

const RegisterChoice = () => {
  const navigate = useNavigate();
  const { siteName, siteDescription } = useSiteSettings();

  const handleRoleSelect = (role) => {
    if (role === 'student') {
      navigate('/register?role=student');
    } else if (role === 'teacher') {
      navigate('/register?role=teacher');
    }
  };

  return (
    <div className="register-choice-container">
      <div className="register-choice-background">
        <span className="bg-orb bg-orb-one" />
        <span className="bg-orb bg-orb-two" />
        <span className="bg-grid" />
      </div>

      <section className="register-choice-hero">
        <div className="register-choice-copy">
          <div className="register-choice-badge">Smart learning platform</div>

          <div className="register-choice-header">
            <div className="logo-container">
              <EducattaLogo size="large" />
            </div>
            <h1>Choose how you want to grow with {siteName}</h1>
            <p>
              {siteDescription || 'Join a beautifully designed learning platform built for ambitious students and inspiring educators.'} Pick your path and start in seconds.
            </p>
          </div>

          <div className="hero-highlights">
            <div className="hero-highlight-card">
              <span className="highlight-title">Personalized journey</span>
              <span className="highlight-text">Tailored onboarding for every role</span>
            </div>
            <div className="hero-highlight-card">
              <span className="highlight-title">Modern tools</span>
              <span className="highlight-text">Track progress, courses, and milestones</span>
            </div>
            <div className="hero-highlight-card">
              <span className="highlight-title">Fast setup</span>
              <span className="highlight-text">Get started with just a few steps</span>
            </div>
          </div>
        </div>

        <div className="register-choice-card">
          <div className="register-panel-head">
            <span className="panel-eyebrow">Registration</span>
            <h2>Select your experience</h2>
            <p>Each experience is tailored to the tools and workflows you need most.</p>
          </div>

          <div className="role-options">
            <div
              className="role-card student-card"
              onClick={() => handleRoleSelect('student')}
            >
              <div className="role-card-glow" />
              <div className="role-card-top">
                <div className="role-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                  </svg>
                </div>
                <span className="role-chip">For learners</span>
              </div>
              <h3>Student</h3>
              <p>
                Access courses, track progress, book interviews, and build momentum toward your goals.
              </p>
              <ul className="role-features">
                <li>Track your learning progress</li>
                <li>Access resources and milestones</li>
                <li>Manage interviews and enrollments</li>
              </ul>
              <button className="btn-student" type="button">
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
              <div className="role-card-glow" />
              <div className="role-card-top">
                <div className="role-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2v20M8 22h8M18 5l-3-3-3 3-3-3-3 3"></path>
                  </svg>
                </div>
                <span className="role-chip">For educators</span>
              </div>
              <h3>Educator</h3>
              <p>
                Create learning experiences, manage students, and grow your impact with powerful teaching tools.
              </p>
              <ul className="role-features">
                <li>Create and manage courses</li>
                <li>Guide student progress</li>
                <li>Organize content and interviews</li>
              </ul>
              <button className="btn-teacher" type="button">
                Register as Educator
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
        </div>
          <div className="login-prompt">
            Already have an account? <Link to="/login">Login here</Link>
          </div>
        </div>
      </section>

      <div className="register-choice-footer">
        <p>© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
        <div className="footer-links">
          <Link to="/terms">Terms of Service</Link>
          <Link to="/privacy">Privacy Policy</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterChoice;