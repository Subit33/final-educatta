import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import '../styles/AuthTheme.css';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await api.post('/auth/forgot-password', { email });
      setMessage(response.data?.message || 'If your account exists, an OTP has been sent.');

      if (response.data?.dev_otp) {
        setMessage((prev) => `${prev} Dev OTP: ${response.data.dev_otp}`);
      }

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
            {loading ? 'Sending OTP...' : 'Send OTP'}
          </button>
        </form>

        <div className="auth-theme-footer-link">
          <Link to="/login">Back to login</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
