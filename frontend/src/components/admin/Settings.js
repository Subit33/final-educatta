import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import '../styles/Settings.css';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [systemSettings, setSystemSettings] = useState({
    general: {
      site_name: 'EduCatta',
      site_description: 'Educational Management System',
      contact_email: 'admin@educatta.com',
      timezone: 'UTC',
      date_format: 'DD/MM/YYYY',
      time_format: '24h'
    },
    notifications: {
      email_notifications: 'true',
      sms_notifications: 'false',
      push_notifications: 'true',
      enrollment_alerts: 'true',
      interview_reminders: 'true',
      payment_notifications: 'true'
    },
    security: {
      password_min_length: '8',
      password_require_special: 'true',
      session_timeout: '30',
      two_factor_auth: 'false',
      login_attempts_limit: '5'
    },
    appearance: {
      theme: 'light',
      primary_color: '#3f51b5',
      sidebar_collapsed: 'false',
      compact_mode: 'false'
    }
  });
  
  const [userPreferences, setUserPreferences] = useState({
    language: 'en',
    timezone: 'UTC',
    email_notifications: 'true',
    push_notifications: 'true',
    theme: 'light',
    date_format: 'DD/MM/YYYY'
  });

  useEffect(() => {
    fetchSettings();
    fetchUserPreferences();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/admin/settings');
      setSystemSettings(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const fetchUserPreferences = async () => {
    try {
      const response = await api.get('/admin/settings/preferences');
      setUserPreferences(response.data);
    } catch (error) {
      console.error('Error fetching user preferences:', error);
    }
  };

  const handleSystemSettingChange = (category, key, value) => {
    setSystemSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  const handleUserPreferenceChange = (key, value) => {
    setUserPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const saveSystemSettings = async () => {
    setSaving(true);
    try {
      await api.put('/admin/settings', { settings: systemSettings });
      setMessage('System settings saved successfully');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage('Error saving settings');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const saveUserPreferences = async () => {
    setSaving(true);
    try {
      await api.put('/admin/settings/preferences', { preferences: userPreferences });
      setMessage('User preferences saved successfully');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error saving preferences:', error);
      setMessage('Error saving preferences');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const renderGeneralSettings = () => (
    <div className="settings-section">
      <h3>General Settings</h3>
      <div className="settings-grid">
        <div className="form-group">
          <label>Site Name</label>
          <input
            type="text"
            value={systemSettings.general.site_name}
            onChange={(e) => handleSystemSettingChange('general', 'site_name', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Site Description</label>
          <textarea
            value={systemSettings.general.site_description}
            onChange={(e) => handleSystemSettingChange('general', 'site_description', e.target.value)}
            rows="3"
          />
        </div>
        <div className="form-group">
          <label>Contact Email</label>
          <input
            type="email"
            value={systemSettings.general.contact_email}
            onChange={(e) => handleSystemSettingChange('general', 'contact_email', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Timezone</label>
          <select
            value={systemSettings.general.timezone}
            onChange={(e) => handleSystemSettingChange('general', 'timezone', e.target.value)}
          >
            <option value="UTC">UTC</option>
            <option value="America/New_York">America/New_York</option>
            <option value="Europe/London">Europe/London</option>
            <option value="Asia/Tokyo">Asia/Tokyo</option>
            <option value="Australia/Perth">Australia/Perth</option>
          </select>
        </div>
        <div className="form-group">
          <label>Date Format</label>
          <select
            value={systemSettings.general.date_format}
            onChange={(e) => handleSystemSettingChange('general', 'date_format', e.target.value)}
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          </select>
        </div>
        <div className="form-group">
          <label>Time Format</label>
          <select
            value={systemSettings.general.time_format}
            onChange={(e) => handleSystemSettingChange('general', 'time_format', e.target.value)}
          >
            <option value="12h">12-hour</option>
            <option value="24h">24-hour</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="settings-section">
      <h3>Notification Settings</h3>
      <div className="settings-grid">
        <div className="form-group">
          <label>Email Notifications</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.notifications.email_notifications === 'true'}
              onChange={(e) => handleSystemSettingChange('notifications', 'email_notifications', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>SMS Notifications</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.notifications.sms_notifications === 'true'}
              onChange={(e) => handleSystemSettingChange('notifications', 'sms_notifications', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Push Notifications</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.notifications.push_notifications === 'true'}
              onChange={(e) => handleSystemSettingChange('notifications', 'push_notifications', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Enrollment Alerts</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.notifications.enrollment_alerts === 'true'}
              onChange={(e) => handleSystemSettingChange('notifications', 'enrollment_alerts', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Interview Reminders</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.notifications.interview_reminders === 'true'}
              onChange={(e) => handleSystemSettingChange('notifications', 'interview_reminders', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Payment Notifications</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.notifications.payment_notifications === 'true'}
              onChange={(e) => handleSystemSettingChange('notifications', 'payment_notifications', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="settings-section">
      <h3>Security Settings</h3>
      <div className="settings-grid">
        <div className="form-group">
          <label>Minimum Password Length</label>
          <input
            type="number"
            min="6"
            max="20"
            value={systemSettings.security.password_min_length}
            onChange={(e) => handleSystemSettingChange('security', 'password_min_length', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Require Special Characters</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.security.password_require_special === 'true'}
              onChange={(e) => handleSystemSettingChange('security', 'password_require_special', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Session Timeout (minutes)</label>
          <input
            type="number"
            min="5"
            max="120"
            value={systemSettings.security.session_timeout}
            onChange={(e) => handleSystemSettingChange('security', 'session_timeout', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Two-Factor Authentication</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.security.two_factor_auth === 'true'}
              onChange={(e) => handleSystemSettingChange('security', 'two_factor_auth', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Login Attempts Limit</label>
          <input
            type="number"
            min="3"
            max="10"
            value={systemSettings.security.login_attempts_limit}
            onChange={(e) => handleSystemSettingChange('security', 'login_attempts_limit', e.target.value)}
          />
        </div>
      </div>
    </div>
  );

  const renderAppearanceSettings = () => (
    <div className="settings-section">
      <h3>Appearance Settings</h3>
      <div className="settings-grid">
        <div className="form-group">
          <label>Theme</label>
          <select
            value={systemSettings.appearance.theme}
            onChange={(e) => handleSystemSettingChange('appearance', 'theme', e.target.value)}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="auto">Auto</option>
          </select>
        </div>
        <div className="form-group">
          <label>Primary Color</label>
          <input
            type="color"
            value={systemSettings.appearance.primary_color}
            onChange={(e) => handleSystemSettingChange('appearance', 'primary_color', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Sidebar Collapsed</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.appearance.sidebar_collapsed === 'true'}
              onChange={(e) => handleSystemSettingChange('appearance', 'sidebar_collapsed', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Compact Mode</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={systemSettings.appearance.compact_mode === 'true'}
              onChange={(e) => handleSystemSettingChange('appearance', 'compact_mode', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderUserPreferences = () => (
    <div className="settings-section">
      <h3>User Preferences</h3>
      <div className="settings-grid">
        <div className="form-group">
          <label>Language</label>
          <select
            value={userPreferences.language}
            onChange={(e) => handleUserPreferenceChange('language', e.target.value)}
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
          </select>
        </div>
        <div className="form-group">
          <label>Timezone</label>
          <select
            value={userPreferences.timezone}
            onChange={(e) => handleUserPreferenceChange('timezone', e.target.value)}
          >
            <option value="UTC">UTC</option>
            <option value="America/New_York">America/New_York</option>
            <option value="Europe/London">Europe/London</option>
            <option value="Asia/Tokyo">Asia/Tokyo</option>
            <option value="Australia/Perth">Australia/Perth</option>
          </select>
        </div>
        <div className="form-group">
          <label>Email Notifications</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={userPreferences.email_notifications === 'true'}
              onChange={(e) => handleUserPreferenceChange('email_notifications', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Push Notifications</label>
          <div className="toggle-switch">
            <input
              type="checkbox"
              checked={userPreferences.push_notifications === 'true'}
              onChange={(e) => handleUserPreferenceChange('push_notifications', e.target.checked.toString())}
            />
            <span className="slider"></span>
          </div>
        </div>
        <div className="form-group">
          <label>Theme</label>
          <select
            value={userPreferences.theme}
            onChange={(e) => handleUserPreferenceChange('theme', e.target.value)}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="auto">Auto</option>
          </select>
        </div>
        <div className="form-group">
          <label>Date Format</label>
          <select
            value={userPreferences.date_format}
            onChange={(e) => handleUserPreferenceChange('date_format', e.target.value)}
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          </select>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return <div className="loading-state">Loading settings...</div>;
  }

  return (
    <div className="settings">
      <div className="page-header">
        <div className="header-content">
          <h1>Settings</h1>
          <p>Manage system settings and user preferences</p>
        </div>
      </div>

      {message && (
        <div className={`notification-message ${message.includes('successfully') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="settings-container">
        <div className="settings-tabs">
          <button
            className={`tab-button ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
          >
            General
          </button>
          <button
            className={`tab-button ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => setActiveTab('notifications')}
          >
            Notifications
          </button>
          <button
            className={`tab-button ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            Security
          </button>
          <button
            className={`tab-button ${activeTab === 'appearance' ? 'active' : ''}`}
            onClick={() => setActiveTab('appearance')}
          >
            Appearance
          </button>
          <button
            className={`tab-button ${activeTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            User Preferences
          </button>
        </div>

        <div className="settings-content">
          {activeTab === 'general' && renderGeneralSettings()}
          {activeTab === 'notifications' && renderNotificationSettings()}
          {activeTab === 'security' && renderSecuritySettings()}
          {activeTab === 'appearance' && renderAppearanceSettings()}
          {activeTab === 'preferences' && renderUserPreferences()}
        </div>

        <div className="settings-actions">
          <button
            className="btn btn-primary"
            onClick={activeTab === 'preferences' ? saveUserPreferences : saveSystemSettings}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;