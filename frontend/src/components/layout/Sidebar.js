import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import EducattaLogo from './EducattaLogo';
import './Sidebar.css';

const resolveAssetUrl = (assetPath) => {
  if (!assetPath) {
    return '';
  }

  if (/^https?:\/\//i.test(assetPath)) {
    return assetPath;
  }

  const apiBaseUrl = String(process.env.REACT_APP_API_URL || '').trim().replace(/\/$/, '');
  if (apiBaseUrl) {
    return `${apiBaseUrl.replace(/\/api$/, '')}${assetPath}`;
  }

  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    return `http://localhost:5001${assetPath}`;
  }

  return assetPath;
};

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user } = useAuth();
  const { siteName } = useSiteSettings();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Different menu items based on user role
  const getMenuItems = () => {
    if (!user) return [];
    
    if (user.role === 'teacher') {
      return [
        { 
          id: 'home', 
          label: 'Dashboard', 
          icon: '🏠',
          path: '/teacher/dashboard'
        },
        { 
          id: 'interview', 
          label: 'Interview', 
          icon: '🗓️',
          path: '/teacher/book-interview'
        },
        { 
          id: 'milestones', 
          label: 'Milestones', 
          icon: '🏆',
          path: '/teacher/milestones'
        },
        { 
          id: 'courses', 
          label: 'My Courses', 
          icon: '📚',
          path: '/teacher/courses'
        },
        { 
          id: 'students', 
          label: 'Students', 
          icon: '👥',
          path: '/teacher/students'
        },
        { 
          id: 'assignments', 
          label: 'Assignments', 
          icon: '📝',
          path: '/teacher/assignments'
        },
        { 
          id: 'schedule', 
          label: 'Schedule', 
          icon: '📅',
          path: '/teacher/schedule'
        },
        { 
          id: 'resources', 
          label: 'Resources', 
          icon: '📂',
          path: '/teacher/resources'
        },
        { 
          id: 'reports', 
          label: 'Reports', 
          icon: '📊',
          path: '/teacher/reports'
        },
        { 
          id: 'profile', 
          label: 'Profile', 
          icon: '👤',
          path: '/teacher/profile'
        },
      ];
    } else if (user.role === 'admin') {
      return [
        { 
          id: 'home', 
          label: 'Dashboard', 
          icon: '🏠',
          path: '/admin/dashboard'
        },
        { 
          id: 'teachers', 
          label: 'Teachers', 
          icon: '👨‍🏫',
          path: '/admin/teachers'
        },
        { 
          id: 'teacher-interviews', 
          label: 'Teacher Interviews', 
          icon: '🗓️',
          path: '/admin/teacher-interviews'
        },
        { 
          id: 'students', 
          label: 'Students', 
          icon: '👨‍🎓',
          path: '/admin/students'
        },
        { 
          id: 'interviews', 
          label: 'Student Interviews', 
          icon: '🗓️',
          path: '/admin/interviews'
        },
        { 
          id: 'courses', 
          label: 'Courses', 
          icon: '📚',
          path: '/admin/courses'
        },
        { 
          id: 'classes', 
          label: 'Classes', 
          icon: '🏫',
          path: '/admin/classes'
        },
        { 
          id: 'syllabi', 
          label: 'Syllabus', 
          icon: '📄',
          path: '/admin/syllabi'
        },
        { 
          id: 'milestones', 
          label: 'Milestones', 
          icon: '🏆',
          path: '/admin/milestones'
        },
        { 
          id: 'reports', 
          label: 'Reports', 
          icon: '📊',
          path: '/admin/reports'
        },
        { 
          id: 'settings', 
          label: 'Settings', 
          icon: '⚙️',
          path: '/admin/settings'
        },
        {
          id: 'access',
          label: 'Access',
          icon: '🔐',
          path: '/admin/access'
        },
      ];
    } else {
      const studentStatus = localStorage.getItem('studentStatus') || 'pending';
      const profileCompleted = localStorage.getItem('profileCompleted') === 'true';
      const hasScheduledSecondInterview = localStorage.getItem('hasScheduledSecondInterview') === 'true';

      const items = [
        {
          id: 'home',
          label: 'Home',
          icon: '🏠',
          path: '/student/dashboard'
        }
      ];

      if (studentStatus === 'pending' || studentStatus === 'interview_scheduled') {
        items.push({
          id: 'interview',
          label: 'Interview',
          icon: '🗓️',
          path: '/student/book-interview'
        });
      }

      if (studentStatus === 'payment_pending') {
        items.push(
          {
            id: 'payment',
            label: 'Enrollment Payment',
            icon: '💳',
            path: '/student/payment'
          },
          {
            id: 'account',
            label: 'Account',
            icon: '👤',
            path: '/student/account'
          }
        );
      }

      if (studentStatus === 'trial' || studentStatus === 'pending_approval') {
        if (!profileCompleted) {
          items.push({
            id: 'profile',
            label: 'Complete Profile',
            icon: '📝',
            path: '/student/complete-profile'
          });
        }

        items.push(
          {
            id: 'learning',
            label: 'Learning',
            icon: '📚',
            path: '/student/learning'
          },
          {
            id: 'tutoring',
            label: 'Progress',
            icon: '📊',
            path: '/student/tutoring'
          },
          {
            id: 'account',
            label: 'Account',
            icon: '👤',
            path: '/student/account'
          }
        );

        items.push({
          id: 'interview-details',
          label: hasScheduledSecondInterview ? 'Interview Details' : 'Second Interview',
          icon: '🗓️',
          path: hasScheduledSecondInterview ? '/student/interview-details' : '/student/book-second-interview'
        });
      }

      if (studentStatus === 'active' || studentStatus === 'paid') {
        items.push(
          {
            id: 'learning',
            label: 'Learning',
            icon: '📚',
            path: '/student/learning'
          },
          {
            id: 'tutoring',
            label: 'Progress',
            icon: '📊',
            path: '/student/tutoring'
          },
          {
            id: 'account',
            label: 'Account',
            icon: '👤',
            path: '/student/account'
          }
        );
      }

      return items;
    }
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

  const getPortalLabel = () => {
    if (!user?.role) {
      return 'Portal';
    }

    return `${user.role.charAt(0).toUpperCase()}${user.role.slice(1)} Portal`;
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

  const profilePictureUrl = resolveAssetUrl(user?.profile_picture);
  const initials = user ? `${user.first_name.charAt(0)}${user.last_name.charAt(0)}` : 'U';

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="logo-container">
          <EducattaLogo size={isCollapsed ? 'small' : 'medium'} />
          {!isCollapsed && <span className="logo-text">{siteName}</span>}
        </div>
        <div className="sidebar-header-actions">
          <button className="toggle-btn" onClick={toggleSidebar} aria-label="Toggle Sidebar">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
          </svg>
          </button>
        </div>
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
              {profilePictureUrl ? (
                <img src={profilePictureUrl} alt={user ? `${user.first_name} ${user.last_name}` : 'User'} className="user-avatar-image" />
              ) : (
                initials
              )}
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

      {showLogoutConfirm && (
        <div className="sidebar-logout-overlay" onClick={cancelLogout}>
          <div className="sidebar-logout-modal" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="sidebar-logout-close" onClick={cancelLogout} aria-label="Close logout modal">
              ×
            </button>
            <div className="sidebar-logout-icon-shell">
              <span className="sidebar-logout-icon">↗</span>
            </div>
            <div className="sidebar-logout-badge">{getPortalLabel()}</div>
            <h3>Ready to sign out?</h3>
            <p>Your account state and progress are saved. You can sign back in any time to continue.</p>
            <div className="sidebar-logout-note">
              <strong>Nothing will be lost</strong>
              <span>You can return later and pick up exactly where you left off.</span>
            </div>
            <div className="sidebar-logout-actions">
              <button className="sidebar-logout-cancel" onClick={cancelLogout}>Stay here</button>
              <button className="sidebar-logout-confirm" onClick={confirmLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;