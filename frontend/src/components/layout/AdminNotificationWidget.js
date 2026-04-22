import React from 'react';
import { useAuth } from '../../context/AuthContext';
import NotificationCenter from '../admin/NotificationCenter';
import './AdminNotificationWidget.css';

const AdminNotificationWidget = () => {
  const { user } = useAuth();

  const isAdmin = user?.role === 'admin' || (Array.isArray(user?.permissions) && user.permissions.includes('admin.access'));

  if (!isAdmin) return null;

  return (
    <div className="admin-notif-floating">
      <NotificationCenter />
    </div>
  );
};

export default AdminNotificationWidget;
