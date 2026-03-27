import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import EducattaLogo from '../layout/EducattaLogo';
import '../styles/Login.css';

const OTP_LENGTH = 6;

const ResetPassword = () => {
  const navigate = useNavigate();
  const initialEmail = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('email') || '';
  }, []);

  const [email, setEmail] = useState(initialEmail);
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const isEmailLocked = Boolean(initialEmail.trim());

  const otpValue = otpDigits.join('');

  const focusOtpInput = (index) => {
    const nextInput = document.getElementById(`otp-${index}`);
    if (nextInput) {
      nextInput.focus();
      nextInput.select();
    }
  };

  const handleOtpChange = (index, rawValue) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    const nextDigits = [...otpDigits];
    nextDigits[index] = digit;
    setOtpDigits(nextDigits);

    if (digit && index < OTP_LENGTH - 1) {
      focusOtpInput(index + 1);
    }
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !otpDigits[index] && index > 0) {
      focusOtpInput(index - 1);
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusOtpInput(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusOtpInput(index + 1);
    }
  };

  const handleOtpPaste = (event) => {
    event.preventDefault();
    const pastedValue = (event.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, OTP_LENGTH);

    if (!pastedValue) return;

    const nextDigits = Array(OTP_LENGTH).fill('');
    pastedValue.split('').forEach((digit, index) => {
      nextDigits[index] = digit;
    });

    setOtpDigits(nextDigits);
    focusOtpInput(Math.min(pastedValue.length, OTP_LENGTH) - 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!email.trim()) {
      setError('Email is required.');
      return;
    }

    if (otpValue.length !== OTP_LENGTH) {
      setError('Please enter the 6-digit OTP code.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/auth/reset-password', {
        email: email.trim(),
        otp: otpValue,
        password
      });
      setMessage(response.data?.message || 'Password reset successful. Redirecting to login...');
      setTimeout(() => navigate('/login'), 1200);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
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
          <div className="login-badge">Account recovery</div>
          <div className="login-brand">
            <EducattaLogo size="large" />
          </div>
          <h1>Reset your password securely in minutes</h1>
          <p>
            Enter your OTP code, set a strong password, and get right back into your learning workspace.
          </p>

          <div className="login-showcase-points">
            <div className="showcase-item">
              <span className="showcase-item-title">6-digit secure code</span>
              <span className="showcase-item-text">Paste or type the OTP from your email to verify your identity.</span>
            </div>
            <div className="showcase-item">
              <span className="showcase-item-title">Protected account flow</span>
              <span className="showcase-item-text">Your email is locked during verification to avoid accidental mistakes.</span>
            </div>
          </div>

          <div className="login-showcase-links">
            <Link to="/login">Back to login</Link>
            <Link to="/forgot-password">Request a new OTP</Link>
          </div>
        </div>

        <div className="login-card reset-password-card">
          <div className="login-header">
            <div className="login-header-logo">
              <EducattaLogo size="large" />
            </div>
            <div className="login-header-badge">Password reset</div>
            <h1>Reset Password</h1>
            <p>Enter your OTP and create a new password.</p>
          </div>

          {message ? <div className="auth-theme-alert success">{message}</div> : null}
          {error ? <div className="error-message">{error}</div> : null}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <div className="input-wrapper">
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  readOnly={isEmailLocked}
                  required
                  placeholder=" "
                />
                <span className="floating-label">Email</span>
              </div>
              {isEmailLocked ? <small className="auth-otp-hint">Email is locked for OTP verification.</small> : null}
            </div>

            <div className="form-group">
              <label htmlFor="otp-0">OTP Code</label>
              <div className="auth-otp-group" onPaste={handleOtpPaste}>
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-${index}`}
                    className="auth-otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={digit}
                    onChange={(event) => handleOtpChange(index, event.target.value)}
                    onKeyDown={(event) => handleOtpKeyDown(index, event)}
                    maxLength={1}
                    aria-label={`OTP digit ${index + 1}`}
                  />
                ))}
              </div>
              <small className="auth-otp-hint">Enter the 6-digit code sent to your email.</small>
            </div>

            <div className="form-group">
              <label htmlFor="password">New Password</label>
              <div className="input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  placeholder=" "
                />
                <span className="floating-label">New Password</span>
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <span className="material-icons" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm New Password</label>
              <div className="input-wrapper">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                  minLength={8}
                  placeholder=" "
                />
                <span className="floating-label">Confirm New Password</span>
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  <span className="material-icons" aria-hidden="true">
                    {showConfirmPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            <button type="submit" className="login-button" disabled={loading}>
              {loading ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>

          <div className="login-footer">
            <p><Link to="/login">Back to login</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
