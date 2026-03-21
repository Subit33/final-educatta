import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import EducattaLogo from './EducattaLogo';
import './Sidebar.css';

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
          id: 'account', 
          label: 'Account', 
          icon: '👤',
          path: '/teacher/account'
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
          {!isCollapsed && <span className="logo-text">{siteName}</span>}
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

export default Sidebar;