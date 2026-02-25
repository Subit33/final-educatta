import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import EducattaLogo from '../layout/EducattaLogo';
import './Sidebar.css';

const StudentSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Get student status from location state or localStorage
  const getStudentStatus = () => {
    // Try to get student status from localStorage if available
    const studentStatus = localStorage.getItem('studentStatus');
    return studentStatus || 'pending';
  };

  const studentStatus = getStudentStatus();

  const getMenuItems = () => {
    if (!user) return [];

    // Get student status from localStorage
    const studentStatus = localStorage.getItem('studentStatus') || 'pending';
    const hasScheduledSecondInterview = localStorage.getItem('hasScheduledSecondInterview') === 'true';

    // Default student menu with conditional items based on status
    const baseMenuItems = [
      { 
        id: 'home', 
        label: 'Home', 
        icon: '🏠',
        path: '/student/dashboard'
      },
      { 
        id: 'account', 
        label: 'Account Information', 
        icon: '👤',
        path: '/student/account'
      },
    ];

    // Add conditional menu items based on status
    if (studentStatus === 'pending') {
      baseMenuItems.push({ 
        id: 'interview', 
        label: 'Book Interview', 
        icon: '🗓️',
        path: '/student/book-interview'
      });
    } else if (studentStatus === 'trial' || studentStatus === 'pending_approval') {
      if (hasScheduledSecondInterview) {
        baseMenuItems.push({ 
          id: 'interview-details', 
          label: 'Interview Details', 
          icon: '🗓️',
          path: '/student/interview-details'
        });
      } else {
        baseMenuItems.push({ 
          id: 'interview', 
          label: 'Book Second Interview', 
          icon: '🗓️',
          path: '/student/book-second-interview'
        });
      }
      
      if (studentStatus === 'trial' && !localStorage.getItem('profileCompleted')) {
        baseMenuItems.push({ 
          id: 'profile', 
          label: 'Complete Profile', 
          icon: '📝',
          path: '/student/complete-profile'
        });
      }
    } else if (studentStatus === 'active' || studentStatus === 'paid') {
      baseMenuItems.push(
        { 
          id: 'learning', 
          label: 'Learning Management', 
          icon: '📚',
          path: '/student/learning'
        },
        { 
          id: 'tutoring', 
          label: 'Tutoring Data', 
          icon: '📊',
          path: '/student/tutoring'
        }
      );
    }

    return baseMenuItems;
  };

  const menuItems = getMenuItems();

  const handleMenuClick = (item) => {
    if (item && item.path) {
      navigate(item.path);
    }
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    logout();
    navigate('/login');
    setShowLogoutConfirm(false);
  };

  const cancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const isActive = (item) => {
    if (item.path) {
      return location.pathname === item.path;
    }
    // For hash-based navigation (legacy)
    return location.hash === `#${item.id}`;
  };

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="logo-container">
          <EducattaLogo size={isCollapsed ? 'small' : 'medium'} />
          {!isCollapsed && <span className="logo-text">EduCatta</span>}
        </div>
        <button className="toggle-btn" onClick={toggleSidebar} aria-label="Toggle Sidebar">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
        </button>
      </div>

      <nav className="sidebar-nav">
        <ul className="menu-list">
          {menuItems.map((item) => (
            <li key={item.id}>
              <button
                className={`menu-item ${isActive(item) ? 'active' : ''}`}
                onClick={() => handleMenuClick(item)}
                title={isCollapsed ? item.label : ''}
              >
                <span className="menu-icon">{item.icon}</span>
                {!isCollapsed && <span className="menu-label">{item.label}</span>}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-footer">
        {!isCollapsed && (
          <div className="user-profile">
            <div className="user-avatar">
              {user ? `${user.first_name.charAt(0)}${user.last_name.charAt(0)}` : 'U'}
            </div>
            <div className="user-info">
              <p className="user-name">{user ? `${user.first_name} ${user.last_name}` : 'User'}</p>
              <p className="user-role">{user ? user.role : 'Guest'}</p>
            </div>
          </div>
        )}
        <button className="logout-btn" onClick={handleLogoutClick} title={isCollapsed ? 'Logout' : ''}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414l2.293 2.293-2.293 2.293z" clipRule="evenodd" />
          </svg>
          {!isCollapsed && <span>Logout</span>}
        </button>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Confirm Logout</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to logout?</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={cancelLogout}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default StudentSidebar;