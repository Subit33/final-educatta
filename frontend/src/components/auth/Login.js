import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import EducattaLogo from '../layout/EducattaLogo';
import '../styles/Login.css';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const { siteName, siteDescription } = useSiteSettings();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    setLoading(true);
    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
    setLoading(false);
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="login-container">
      <div className="login-background">
        <span className="login-orb login-orb-one" />
        <span className="login-orb login-orb-two" />
        <span className="login-grid" />
      </div>

      <div className="login-shell">
        <div className="login-showcase">
          <div className="login-badge">Secure sign in</div>
          <div className="login-brand">
            <EducattaLogo size="large" />
          </div>
          <h1>Welcome back to your modern learning workspace</h1>
          <p>
            Sign in to continue managing courses, interviews, milestones, reports,
            and everything you need inside {siteName}.
          </p>

          <div className="login-showcase-points">
            <div className="showcase-item">
              <span className="showcase-item-title">Unified workspace</span>
              <span className="showcase-item-text">Everything you need in one polished dashboard.</span>
            </div>
            <div className="showcase-item">
              <span className="showcase-item-title">Fast and focused</span>
              <span className="showcase-item-text">Quick access to your tools, students, and courses.</span>
            </div>
            <div className="showcase-item">
              <span className="showcase-item-title">Built for growth</span>
              <span className="showcase-item-text">Designed to support both learners and educators.</span>
            </div>
          </div>

          <div className="login-showcase-links">
            <Link to="/register-choice">Create a new account</Link>
            <Link to="/register">Go to registration</Link>
          </div>
        </div>

        <div className="login-card">
          <div className="login-header">
            <div className="login-header-logo">
              <EducattaLogo size="large" />
            </div>
            <div className="login-header-badge">Account access</div>
            <h1>Welcome Back</h1>
            <p>Sign in to continue to {siteName}</p>
            {siteDescription ? <span className="login-header-subtitle">{siteDescription}</span> : null}
          </div>
          
          <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className="input-wrapper">
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder=" "
              />
              <span className="floating-label">Email</span>
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder=" "
              />
              <span className="floating-label">Password</span>
              <button 
                type="button" 
                className="password-toggle"
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                  </svg>
                )}
              </button>
            </div>
          </div>
          
          <div className="form-options">
            <div className="remember-me">
              <input type="checkbox" id="remember" />
              <label htmlFor="remember">Remember me</label>
            </div>
            <Link to="/forgot-password" className="forgot-password">Forgot password?</Link>
          </div>
          
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? (
              <div className="loading-spinner"></div>
            ) : (
              'Sign In'
            )}
          </button>
          </form>
          
          <div className="login-footer">
            <p>Don't have an account? <Link to="/register-choice">Sign up</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;