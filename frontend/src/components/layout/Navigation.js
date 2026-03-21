import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import NavigationCSS from '../styles/Navigation.css';

const Navigation = () => {
  const { user, logout } = useAuth();
  const { siteName } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();

  // Don't show navigation on auth pages or dashboard
  if (location.pathname === '/login' || 
      location.pathname === '/register' || 
      location.pathname === '/dashboard') {
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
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
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navigation;