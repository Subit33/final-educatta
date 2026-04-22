import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import './NotificationCenter.css';

const NotificationCenter = () => {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString();
  };

  const fetchUnreadNotifications = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/notifications');

      if (response.data.success) {
        setNotifications(response.data.notifications || []);
      }
    } catch (_error) {
      // silently ignore
    } finally {
      setLoading(false);
    }
  };

  const handleOpenToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);

    if (nextOpen) {
      fetchUnreadNotifications();
    }
  };

  const getNotificationTargetPath = (notification) => {
    const title = String(notification?.title || '').toLowerCase();
    const message = String(notification?.message || '').toLowerCase();
    const content = `${title} ${message}`;

    if (content.includes('teacher application') || content.includes('tutor application')) {
      return '/admin/teachers';
    }

    if (content.includes('teacher interview')) {
      return '/admin/teacher-interviews';
    }

    if (content.includes('student interview') || content.includes('interview approved') || content.includes('interview rejected')) {
      return '/admin/interviews';
    }

    if (content.includes('student')) {
      return '/admin/students';
    }

    return '/admin/dashboard';
  };

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.is_read) {
        await api.put(`/admin/notifications/${notification.id}/read`);
        setNotifications((prev) =>
          prev.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item))
        );
      }
    } catch (_error) {
      // silently ignore
    }

    const targetPath = getNotificationTargetPath(notification);
    setOpen(false);
    navigate(targetPath);
  };

  const handleMarkAllRead = async () => {
    if (!notifications.length || actionLoading) {
      return;
    }

    try {
      setActionLoading(true);
      await Promise.all(notifications.map((item) => api.put(`/admin/notifications/${item.id}/read`)));
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    } catch (_error) {
      // silently ignore
    } finally {
      setActionLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (!notifications.length || actionLoading) {
      return;
    }

    try {
      setActionLoading(true);
      await Promise.all(notifications.map((item) => api.delete(`/admin/notifications/${item.id}`)));
      setNotifications([]);
    } catch (_error) {
      // silently ignore
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    fetchUnreadNotifications();
    const interval = setInterval(fetchUnreadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div className="notification-center" ref={containerRef}>
      <button
        className={`notification-bell ${unreadCount > 0 ? 'has-unread' : ''}`}
        onClick={handleOpenToggle}
        title="Notifications"
        type="button"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open ? (
        <div className="notification-modal" role="dialog" aria-label="Admin notifications">
          <div className="notification-modal-header">
            <strong>Notifications</strong>
            <span>{unreadCount}</span>
          </div>

          <div className="notification-modal-actions">
            <button type="button" onClick={handleMarkAllRead} disabled={!notifications.length || actionLoading}>
              Mark all read
            </button>
            <button type="button" onClick={handleClearAll} disabled={!notifications.length || actionLoading}>
              Clear
            </button>
          </div>

          <div className="notification-modal-list">
            {loading ? (
              <div className="notification-modal-empty">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="notification-modal-empty">No notifications</div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`notification-modal-item ${!item.is_read ? 'is-unread' : ''}`}
                  onClick={() => handleNotificationClick(item)}
                >
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.message}</p>
                  </div>
                  <span>{formatTime(item.created_at)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default NotificationCenter;
