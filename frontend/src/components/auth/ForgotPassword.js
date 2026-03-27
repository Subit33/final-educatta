import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import '../styles/AuthTheme.css';

const OTP_COOLDOWN_SECONDS = 45;

const ForgotPassword = () => {
  const navigate = useNavigate();
  const initialEmail = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('email') || '';
  }, []);

  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldownSeconds <= 0) return;

    const timerId = window.setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [cooldownSeconds]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (cooldownSeconds > 0) {
      setError(`Please wait ${cooldownSeconds}s before requesting another OTP.`);
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await api.post('/auth/forgot-password', { email });
      setMessage(response.data?.message || 'If your account exists, an OTP has been sent.');

      if (response.data?.dev_otp) {
        setMessage((prev) => `${prev} Dev OTP: ${response.data.dev_otp}`);
      }

      setCooldownSeconds(OTP_COOLDOWN_SECONDS);

      setTimeout(() => {
        navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`);
      }, 1200);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to process request right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-theme-page">
      <div className="auth-theme-card">
        <h1>Forgot Password</h1>
        <p>Enter your account email and we will send a one-time password (OTP).</p>

        {message ? <div className="auth-theme-alert success">{message}</div> : null}
        {error ? <div className="auth-theme-alert error">{error}</div> : null}

        <form onSubmit={handleSubmit} className="auth-theme-form">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            placeholder="you@example.com"
          />

          <button type="submit" disabled={loading}>
            {loading
              ? 'Sending OTP...'
              : cooldownSeconds > 0
                ? `Request again in ${cooldownSeconds}s`
                : 'Send OTP'}
          </button>
          {cooldownSeconds > 0 ? (
            <small className="auth-otp-hint">OTP requests are rate-limited to prevent spam.</small>
          ) : null}
        </form>

        <div className="auth-theme-footer-link">
          <Link to="/login">Back to login</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
