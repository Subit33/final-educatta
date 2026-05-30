import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import NavigationCSS from '../styles/Navigation.css';

const Navigation = () => {
  const { user, logout } = useAuth();
  const { siteName } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Don't show navigation on auth pages or dashboard
  if (location.pathname === '/login' || 
      location.pathname === '/register' || 
      location.pathname === '/dashboard') {
    return null;
  }

  const handleLogoutClick = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
      navigate('/login', { replace: true });
    } finally {
      setShowLogoutModal(false);
    }
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/">{siteName}</Link>
      </div>
      
      <div className="nav-links">
        {user ? (
          <>
            <span className="nav-user">Welcome, {user.first_name} ({user.role})</span>
            <button type="button" onClick={handleLogoutClick} className="logout-btn">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
      {showLogoutModal && (
        <div className="nav-logout-modal-backdrop" onClick={cancelLogout}>
          <div className="nav-logout-modal" onClick={(event) => event.stopPropagation()}>
            <h3>Confirm logout</h3>
            <p>Are you sure you want to log out now?</p>
            <div className="nav-logout-modal-actions">
              <button type="button" className="logout-btn nav-logout-cancel" onClick={cancelLogout}>Cancel</button>
              <button type="button" className="logout-btn" onClick={confirmLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;