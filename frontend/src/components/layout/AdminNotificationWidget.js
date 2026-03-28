import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAdminNotifications } from '../../context/AdminNotificationContext';
import './AdminNotificationWidget.css';

const AdminNotificationWidget = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { pendingCounts } = useAdminNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  const isAdmin = user?.role === 'admin' || (Array.isArray(user?.permissions) && user.permissions.includes('admin.access'));

  const totalPending = pendingCounts
    ? pendingCounts.studentInterviews + pendingCounts.teacherInterviews + pendingCounts.teacherApplications
    : 0;

  useEffect(() => {
    if (!open) return;

    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  if (!isAdmin) return null;

  return (
    <div className="admin-notif-floating" ref={panelRef}>
      <button
        type="button"
        className={`admin-notif-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="Open notifications"
        title="Notifications"
      >
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        <span className="admin-notif-label">Notifications</span>
        {totalPending > 0 && <span className="admin-notif-badge">{totalPending > 99 ? '99+' : totalPending}</span>}
      </button>

      {open && (
        <div className="admin-notif-panel">
          <div className="admin-notif-panel-head">
            <span>Pending Reviews</span>
            <span className="admin-notif-panel-total">{totalPending} total</span>
          </div>

          {totalPending === 0 ? (
            <div className="admin-notif-empty">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeLinecap="round" />
                <polyline points="22 4 12 14.01 9 11.01" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>All queues are clear</span>
            </div>
          ) : (
            <div className="admin-notif-list">
              {pendingCounts?.studentInterviews > 0 && (
                <button
                  type="button"
                  className="admin-notif-item"
                  onClick={() => {
                    navigate('/admin/interviews');
                    setOpen(false);
                  }}
                >
                  <span className="admin-notif-item-icon">SI</span>
                  <span className="admin-notif-item-label">Student Interviews</span>
                  <span className="admin-notif-item-count">{pendingCounts.studentInterviews}</span>
                </button>
              )}

              {pendingCounts?.teacherInterviews > 0 && (
                <button
                  type="button"
                  className="admin-notif-item"
                  onClick={() => {
                    navigate('/admin/teacher-interviews');
                    setOpen(false);
                  }}
                >
                  <span className="admin-notif-item-icon">TI</span>
                  <span className="admin-notif-item-label">Teacher Interviews</span>
                  <span className="admin-notif-item-count">{pendingCounts.teacherInterviews}</span>
                </button>
              )}

              {pendingCounts?.teacherApplications > 0 && (
                <button
                  type="button"
                  className="admin-notif-item"
                  onClick={() => {
                    navigate('/admin/teachers');
                    setOpen(false);
                  }}
                >
                  <span className="admin-notif-item-icon">TA</span>
                  <span className="admin-notif-item-label">Teacher Applications</span>
                  <span className="admin-notif-item-count">{pendingCounts.teacherApplications}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminNotificationWidget;
