import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import api from '../services/api';

const AdminNotificationContext = createContext({ pendingCounts: null });

export const useAdminNotifications = () => useContext(AdminNotificationContext);

export const AdminNotificationProvider = ({ children }) => {
  const { user, loading } = useAuth();
  const [pendingCounts, setPendingCounts] = useState(null);
  const previousPendingRef = useRef(null);
  const hasBootstrappedRef = useRef(false);

  const isAdmin =
    !loading &&
    user &&
    (user.role === 'admin' ||
      (Array.isArray(user.permissions) && user.permissions.includes('admin.access')));

  useEffect(() => {
    if (!isAdmin) {
      setPendingCounts(null);
      previousPendingRef.current = null;
      hasBootstrappedRef.current = false;
      return;
    }

    let isMounted = true;

    const poll = async () => {
      try {
        const response = await api.get('/admin/dashboard/stats');
        if (!isMounted) return;

        const nextStats = response.data || {};
        const nextPending = {
          studentInterviews: Number(nextStats.pendingStudentInterviews || 0),
          teacherInterviews: Number(nextStats.pendingTeacherInterviews || 0),
          teacherApplications: Number(nextStats.pendingTeacherApplications || 0),
        };

        // Keep polling counts in context only; notification UI is user-driven via the bell modal.
        previousPendingRef.current = nextPending;
        hasBootstrappedRef.current = true;
        setPendingCounts(nextPending);
      } catch {
        // Silent — don't disrupt the UI for background poll failures.
      }
    };

    poll();
    const interval = setInterval(poll, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isAdmin]);

  return (
    <AdminNotificationContext.Provider value={{ pendingCounts }}>
      {children}
    </AdminNotificationContext.Provider>
  );
};
