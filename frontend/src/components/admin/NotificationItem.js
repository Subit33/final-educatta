import React from 'react';
import './NotificationItem.css';

const NotificationItem = ({ notification, onClick, onDelete }) => {
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'success':
        return '✓';
      case 'warning':
        return '⚠';
      case 'error':
        return '✕';
      case 'info':
      default:
        return 'ℹ';
    }
  };

  return (
    <div
      className={`notification-item ${!notification.is_read ? 'unread' : ''} notification-${notification.type}`}
      onClick={onClick}
    >
      {/* Icon */}
      <div className={`notification-icon notification-icon-${notification.type}`}>
        {getTypeIcon(notification.type)}
      </div>

      {/* Content */}
      <div className="notification-content">
        <p className="notification-title">{notification.title}</p>
        <p className="notification-message">{notification.message}</p>
        <span className="notification-time">{formatTime(notification.created_at)}</span>
      </div>

      {/* Close Button */}
      <button
        className="notification-close"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(e);
        }}
        title="Dismiss notification"
      >
        ×
      </button>

      {/* Unread Indicator */}
      {!notification.is_read && (
        <div className="unread-indicator"></div>
      )}
    </div>
  );
};

export default NotificationItem;
