import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';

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

        if (hasBootstrappedRef.current && previousPendingRef.current) {
          const prev = previousPendingRef.current;

          const newStudentInterviews = nextPending.studentInterviews - prev.studentInterviews;
          if (newStudentInterviews > 0) {
            toast.success(
              `${newStudentInterviews} new student interview request${newStudentInterviews > 1 ? 's' : ''} pending review.`
            );
          }

          const newTeacherInterviews = nextPending.teacherInterviews - prev.teacherInterviews;
          if (newTeacherInterviews > 0) {
            toast.success(
              `${newTeacherInterviews} new teacher interview request${newTeacherInterviews > 1 ? 's' : ''} pending review.`
            );
          }

          const newTeacherApplications = nextPending.teacherApplications - prev.teacherApplications;
          if (newTeacherApplications > 0) {
            toast.success(
              `${newTeacherApplications} new teacher application${newTeacherApplications > 1 ? 's' : ''} pending review.`
            );
          }
        } else {
          // First load — show a summary if anything is already pending.
          const parts = [];
          if (nextPending.studentInterviews > 0)
            parts.push(`${nextPending.studentInterviews} student interview${nextPending.studentInterviews > 1 ? 's' : ''}`);
          if (nextPending.teacherInterviews > 0)
            parts.push(`${nextPending.teacherInterviews} teacher interview${nextPending.teacherInterviews > 1 ? 's' : ''}`);
          if (nextPending.teacherApplications > 0)
            parts.push(`${nextPending.teacherApplications} teacher application${nextPending.teacherApplications > 1 ? 's' : ''}`);

          if (parts.length > 0) {
            toast(`${parts.join(', ')} pending review.`, { icon: '🔔', duration: 5000 });
          }
        }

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
