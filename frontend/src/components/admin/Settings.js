import React, { useEffect, useMemo, useState } from 'react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import api from '../../services/api';
import '../styles/Settings.css';

const DEFAULT_SYSTEM_SETTINGS = {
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
    primary_color: '#4f46e5',
    sidebar_collapsed: 'false',
    compact_mode: 'false'
  }
};

const DEFAULT_USER_PREFERENCES = {
  language: 'en',
  timezone: 'UTC',
  email_notifications: 'true',
  push_notifications: 'true',
  theme: 'light',
  date_format: 'DD/MM/YYYY'
};

const TAB_CONFIG = [
  {
    key: 'general',
    label: 'General',
    icon: '⚙️',
    description: 'Site identity, locale, and time display.',
    title: 'General Settings',
    accent: 'var(--admin-primary)'
  },
  {
    key: 'notifications',
    label: 'Notifications',
    icon: '🔔',
    description: 'Control alert channels and reminder delivery.',
    title: 'Notification Settings',
    accent: 'var(--admin-warning)'
  },
  {
    key: 'security',
    label: 'Security',
    icon: '🛡️',
    description: 'Password policy, session, and login protection.',
    title: 'Security Settings',
    accent: 'var(--admin-danger)'
  },
  {
    key: 'appearance',
    label: 'Appearance',
    icon: '🎨',
    description: 'Theme tone, accent color, and interface density.',
    title: 'Appearance Settings',
    accent: 'var(--admin-info)'
  },
  {
    key: 'preferences',
    label: 'Preferences',
    icon: '👤',
    description: 'Personal workspace defaults for this account.',
    title: 'User Preferences',
    accent: 'var(--admin-success)'
  }
];

const BOOLEAN_KEYS = new Set([
  'email_notifications',
  'sms_notifications',
  'push_notifications',
  'enrollment_alerts',
  'interview_reminders',
  'payment_notifications',
  'password_require_special',
  'two_factor_auth',
  'sidebar_collapsed',
  'compact_mode'
]);

const normalizeValue = (key, value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (BOOLEAN_KEYS.has(key)) {
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    return String(value) === 'true' ? 'true' : 'false';
  }
  return String(value);
};

const mergeSettings = (defaults, incoming = {}) => {
  const merged = {};

  Object.entries(defaults).forEach(([category, values]) => {
    merged[category] = {};

    Object.entries(values).forEach(([key, fallback]) => {
      merged[category][key] = normalizeValue(key, incoming?.[category]?.[key], fallback);
    });
  });

  return merged;
};

const mergePreferences = (defaults, incoming = {}) => {
  const merged = {};

  Object.entries(defaults).forEach(([key, fallback]) => {
    merged[key] = normalizeValue(key, incoming?.[key], fallback);
  });

  return merged;
};

const isEnabled = (value) => String(value) === 'true';

const Settings = () => {
  const { refreshSettings } = useSiteSettings();
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [systemSettings, setSystemSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [initialSystemSettings, setInitialSystemSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [userPreferences, setUserPreferences] = useState(DEFAULT_USER_PREFERENCES);
  const [initialUserPreferences, setInitialUserPreferences] = useState(DEFAULT_USER_PREFERENCES);

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (!notice) return undefined;

    const timeout = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timeout);
  }, [notice]);

  const loadSettings = async () => {
    setLoading(true);
    setError('');

    const [settingsResult, preferencesResult] = await Promise.allSettled([
      api.get('/admin/settings'),
      api.get('/admin/settings/preferences')
    ]);

    let nextSystemSettings = DEFAULT_SYSTEM_SETTINGS;
    let nextPreferences = DEFAULT_USER_PREFERENCES;
    let partialFailure = false;

    if (settingsResult.status === 'fulfilled') {
      nextSystemSettings = mergeSettings(DEFAULT_SYSTEM_SETTINGS, settingsResult.value.data || {});
    } else {
      partialFailure = true;
      console.error('Error fetching settings:', settingsResult.reason);
    }

    if (preferencesResult.status === 'fulfilled') {
      nextPreferences = mergePreferences(DEFAULT_USER_PREFERENCES, preferencesResult.value.data || {});
    } else {
      partialFailure = true;
      console.error('Error fetching user preferences:', preferencesResult.reason);
    }

    setSystemSettings(nextSystemSettings);
    setInitialSystemSettings(nextSystemSettings);
    setUserPreferences(nextPreferences);
    setInitialUserPreferences(nextPreferences);
    setLastSyncedAt(new Date());
    setLoading(false);

    if (partialFailure) {
      setError('Some settings could not be loaded. Default values are shown where data was missing.');
    }
  };

  const handleSystemSettingChange = (category, key, value) => {
    setSystemSettings((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  const handleUserPreferenceChange = (key, value) => {
    setUserPreferences((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const systemDirty = JSON.stringify(systemSettings) !== JSON.stringify(initialSystemSettings);
  const preferencesDirty = JSON.stringify(userPreferences) !== JSON.stringify(initialUserPreferences);
  const isPreferencesTab = activeTab === 'preferences';
  const currentDirty = isPreferencesTab ? preferencesDirty : systemDirty;

  const currentTabMeta = useMemo(
    () => TAB_CONFIG.find((tab) => tab.key === activeTab) || TAB_CONFIG[0],
    [activeTab]
  );

  const handleResetCurrent = () => {
    if (isPreferencesTab) {
      setUserPreferences(initialUserPreferences);
      setNotice({ type: 'success', text: 'Unsaved preference changes were reset.' });
      return;
    }

    setSystemSettings(initialSystemSettings);
    setNotice({ type: 'success', text: 'Unsaved system changes were reset.' });
  };

  const saveSystemSettings = async () => {
    setSaving(true);
    try {
      await api.put('/admin/settings', { settings: systemSettings });
      await refreshSettings();
      setInitialSystemSettings(systemSettings);
      setLastSyncedAt(new Date());
      setNotice({ type: 'success', text: 'System settings saved successfully.' });
    } catch (saveError) {
      console.error('Error saving settings:', saveError);
      setNotice({ type: 'error', text: 'Failed to save system settings.' });
    } finally {
      setSaving(false);
    }
  };

  const saveUserPreferences = async () => {
    setSaving(true);
    try {
      await api.put('/admin/settings/preferences', { preferences: userPreferences });
      setInitialUserPreferences(userPreferences);
      setLastSyncedAt(new Date());
      setNotice({ type: 'success', text: 'User preferences saved successfully.' });
    } catch (saveError) {
      console.error('Error saving preferences:', saveError);
      setNotice({ type: 'error', text: 'Failed to save user preferences.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCurrent = () => {
    if (!currentDirty) return;
    if (isPreferencesTab) {
      saveUserPreferences();
    } else {
      saveSystemSettings();
    }
  };

  const renderField = ({ id, label, hint, children, wide = false, compact = false }) => (
    <div className={`settings-field ${wide ? 'wide' : ''} ${compact ? 'compact' : ''}`}>
      <div className="settings-field-top">
        <label htmlFor={id}>{label}</label>
        {hint ? <span>{hint}</span> : null}
      </div>
      {children}
    </div>
  );

  const renderTextInput = ({ id, label, value, onChange, type = 'text', hint, min, max }) =>
    renderField({
      id,
      label,
      hint,
      children: (
        <input
          id={id}
          type={type}
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(e.target.value)}
        />
      )
    });

  const renderTextArea = ({ id, label, value, onChange, hint, rows = 4 }) =>
    renderField({
      id,
      label,
      hint,
      wide: true,
      children: <textarea id={id} value={value} rows={rows} onChange={(e) => onChange(e.target.value)} />
    });

  const renderSelect = ({ id, label, value, onChange, hint, options }) =>
    renderField({
      id,
      label,
      hint,
      children: (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )
    });

  const renderToggle = ({ id, label, value, onChange, hint }) =>
    renderField({
      id,
      label,
      hint,
      compact: true,
      children: (
        <label className="settings-switch" htmlFor={id}>
          <input
            id={id}
            type="checkbox"
            checked={isEnabled(value)}
            onChange={(e) => onChange(e.target.checked ? 'true' : 'false')}
          />
          <span className="settings-switch-track" />
          <span className="settings-switch-label">{isEnabled(value) ? 'Enabled' : 'Disabled'}</span>
        </label>
      )
    });

  const renderSummaryCard = (title, value, meta, toneClass) => (
    <div className={`settings-summary-card ${toneClass}`}>
      <span className="settings-summary-label">{title}</span>
      <strong>{value}</strong>
      <small>{meta}</small>
    </div>
  );

  const renderGeneralSettings = () => (
    <div className="settings-panel-grid">
      {renderTextInput({
        id: 'site_name',
        label: 'Site Name',
        hint: 'Primary name displayed throughout the platform.',
        value: systemSettings.general.site_name,
        onChange: (value) => handleSystemSettingChange('general', 'site_name', value)
      })}
      {renderTextInput({
        id: 'contact_email',
        label: 'Contact Email',
        type: 'email',
        hint: 'Used in public contact and system communication.',
        value: systemSettings.general.contact_email,
        onChange: (value) => handleSystemSettingChange('general', 'contact_email', value)
      })}
      {renderTextArea({
        id: 'site_description',
        label: 'Site Description',
        hint: 'Short description used in onboarding and summaries.',
        value: systemSettings.general.site_description,
        onChange: (value) => handleSystemSettingChange('general', 'site_description', value)
      })}
      {renderSelect({
        id: 'timezone',
        label: 'Timezone',
        hint: 'Default timezone for scheduling and timestamps.',
        value: systemSettings.general.timezone,
        onChange: (value) => handleSystemSettingChange('general', 'timezone', value),
        options: [
          { value: 'UTC', label: 'UTC' },
          { value: 'America/New_York', label: 'America/New_York' },
          { value: 'Europe/London', label: 'Europe/London' },
          { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
          { value: 'Australia/Perth', label: 'Australia/Perth' }
        ]
      })}
      {renderSelect({
        id: 'date_format',
        label: 'Date Format',
        hint: 'Default date style for platform-wide displays.',
        value: systemSettings.general.date_format,
        onChange: (value) => handleSystemSettingChange('general', 'date_format', value),
        options: [
          { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
          { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
          { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
        ]
      })}
      {renderSelect({
        id: 'time_format',
        label: 'Time Format',
        hint: 'Choose between 12-hour and 24-hour time.',
        value: systemSettings.general.time_format,
        onChange: (value) => handleSystemSettingChange('general', 'time_format', value),
        options: [
          { value: '12h', label: '12-hour' },
          { value: '24h', label: '24-hour' }
        ]
      })}
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="settings-panel-grid">
      {renderToggle({
        id: 'email_notifications',
        label: 'Email Notifications',
        hint: 'Allow system-wide email delivery.',
        value: systemSettings.notifications.email_notifications,
        onChange: (value) => handleSystemSettingChange('notifications', 'email_notifications', value)
      })}
      {renderToggle({
        id: 'sms_notifications',
        label: 'SMS Notifications',
        hint: 'Enable text message communication.',
        value: systemSettings.notifications.sms_notifications,
        onChange: (value) => handleSystemSettingChange('notifications', 'sms_notifications', value)
      })}
      {renderToggle({
        id: 'push_notifications',
        label: 'Push Notifications',
        hint: 'Enable browser or device push alerts.',
        value: systemSettings.notifications.push_notifications,
        onChange: (value) => handleSystemSettingChange('notifications', 'push_notifications', value)
      })}
      {renderToggle({
        id: 'enrollment_alerts',
        label: 'Enrollment Alerts',
        hint: 'Notify admins when new enrollments happen.',
        value: systemSettings.notifications.enrollment_alerts,
        onChange: (value) => handleSystemSettingChange('notifications', 'enrollment_alerts', value)
      })}
      {renderToggle({
        id: 'interview_reminders',
        label: 'Interview Reminders',
        hint: 'Reminders for scheduled interviews.',
        value: systemSettings.notifications.interview_reminders,
        onChange: (value) => handleSystemSettingChange('notifications', 'interview_reminders', value)
      })}
      {renderToggle({
        id: 'payment_notifications',
        label: 'Payment Notifications',
        hint: 'Status updates for billing and payments.',
        value: systemSettings.notifications.payment_notifications,
        onChange: (value) => handleSystemSettingChange('notifications', 'payment_notifications', value)
      })}
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="settings-panel-grid">
      {renderTextInput({
        id: 'password_min_length',
        label: 'Minimum Password Length',
        type: 'number',
        min: '6',
        max: '20',
        hint: 'Minimum character count for user passwords.',
        value: systemSettings.security.password_min_length,
        onChange: (value) => handleSystemSettingChange('security', 'password_min_length', value)
      })}
      {renderTextInput({
        id: 'session_timeout',
        label: 'Session Timeout',
        type: 'number',
        min: '5',
        max: '120',
        hint: 'Automatic logout timeout in minutes.',
        value: systemSettings.security.session_timeout,
        onChange: (value) => handleSystemSettingChange('security', 'session_timeout', value)
      })}
      {renderTextInput({
        id: 'login_attempts_limit',
        label: 'Login Attempts Limit',
        type: 'number',
        min: '3',
        max: '10',
        hint: 'Maximum failed attempts before lockout action.',
        value: systemSettings.security.login_attempts_limit,
        onChange: (value) => handleSystemSettingChange('security', 'login_attempts_limit', value)
      })}
      {renderToggle({
        id: 'password_require_special',
        label: 'Require Special Characters',
        hint: 'Force password complexity requirements.',
        value: systemSettings.security.password_require_special,
        onChange: (value) => handleSystemSettingChange('security', 'password_require_special', value)
      })}
      {renderToggle({
        id: 'two_factor_auth',
        label: 'Two-Factor Authentication',
        hint: 'Require a second factor during sign in.',
        value: systemSettings.security.two_factor_auth,
        onChange: (value) => handleSystemSettingChange('security', 'two_factor_auth', value)
      })}
    </div>
  );

  const renderAppearanceSettings = () => (
    <div className="settings-panel-grid">
      {renderSelect({
        id: 'appearance_theme',
        label: 'Theme Mode',
        hint: 'Choose the default visual mode.',
        value: systemSettings.appearance.theme,
        onChange: (value) => handleSystemSettingChange('appearance', 'theme', value),
        options: [
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
          { value: 'auto', label: 'Auto' }
        ]
      })}
      {renderField({
        id: 'primary_color',
        label: 'Primary Accent',
        hint: 'Brand color for primary actions and highlights.',
        children: (
          <div className="settings-color-row">
            <input
              id="primary_color"
              type="color"
              value={systemSettings.appearance.primary_color}
              onChange={(e) => handleSystemSettingChange('appearance', 'primary_color', e.target.value)}
            />
            <span className="settings-color-value">{systemSettings.appearance.primary_color}</span>
          </div>
        )
      })}
      {renderToggle({
        id: 'sidebar_collapsed',
        label: 'Collapsed Sidebar by Default',
        hint: 'Start the admin navigation in compact mode.',
        value: systemSettings.appearance.sidebar_collapsed,
        onChange: (value) => handleSystemSettingChange('appearance', 'sidebar_collapsed', value)
      })}
      {renderToggle({
        id: 'compact_mode',
        label: 'Compact Density',
        hint: 'Reduce spacing for data-dense views.',
        value: systemSettings.appearance.compact_mode,
        onChange: (value) => handleSystemSettingChange('appearance', 'compact_mode', value)
      })}
      <div className="settings-preview-card">
        <span className="settings-preview-label">Live Preview</span>
        <div className={`settings-preview-surface ${systemSettings.appearance.theme}`}>
          <div
            className="settings-preview-pill"
            style={{ backgroundColor: systemSettings.appearance.primary_color }}
          />
          <strong>{systemSettings.general.site_name || 'EduCatta'}</strong>
          <span>{systemSettings.appearance.theme} mode · {isEnabled(systemSettings.appearance.compact_mode) ? 'compact' : 'comfortable'} density</span>
        </div>
      </div>
    </div>
  );

  const renderUserPreferences = () => (
    <div className="settings-panel-grid">
      {renderSelect({
        id: 'language',
        label: 'Language',
        hint: 'Personal language preference for your workspace.',
        value: userPreferences.language,
        onChange: (value) => handleUserPreferenceChange('language', value),
        options: [
          { value: 'en', label: 'English' },
          { value: 'es', label: 'Spanish' },
          { value: 'fr', label: 'French' },
          { value: 'de', label: 'German' }
        ]
      })}
      {renderSelect({
        id: 'pref_timezone',
        label: 'Timezone',
        hint: 'Your preferred timezone for dashboards and schedules.',
        value: userPreferences.timezone,
        onChange: (value) => handleUserPreferenceChange('timezone', value),
        options: [
          { value: 'UTC', label: 'UTC' },
          { value: 'America/New_York', label: 'America/New_York' },
          { value: 'Europe/London', label: 'Europe/London' },
          { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
          { value: 'Australia/Perth', label: 'Australia/Perth' }
        ]
      })}
      {renderSelect({
        id: 'pref_theme',
        label: 'Preferred Theme',
        hint: 'Override the default appearance just for you.',
        value: userPreferences.theme,
        onChange: (value) => handleUserPreferenceChange('theme', value),
        options: [
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
          { value: 'auto', label: 'Auto' }
        ]
      })}
      {renderSelect({
        id: 'pref_date_format',
        label: 'Preferred Date Format',
        hint: 'How dates should appear in your workspace.',
        value: userPreferences.date_format,
        onChange: (value) => handleUserPreferenceChange('date_format', value),
        options: [
          { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
          { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
          { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
        ]
      })}
      {renderToggle({
        id: 'pref_email_notifications',
        label: 'Email Notifications',
        hint: 'Receive email updates for account-level events.',
        value: userPreferences.email_notifications,
        onChange: (value) => handleUserPreferenceChange('email_notifications', value)
      })}
      {renderToggle({
        id: 'pref_push_notifications',
        label: 'Push Notifications',
        hint: 'Receive browser notifications when available.',
        value: userPreferences.push_notifications,
        onChange: (value) => handleUserPreferenceChange('push_notifications', value)
      })}
    </div>
  );

  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'general':
        return renderGeneralSettings();
      case 'notifications':
        return renderNotificationSettings();
      case 'security':
        return renderSecuritySettings();
      case 'appearance':
        return renderAppearanceSettings();
      case 'preferences':
        return renderUserPreferences();
      default:
        return renderGeneralSettings();
    }
  };

  if (loading) {
    return (
      <div className="settings settings-loading-shell">
        <div className="loading-state">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="settings">
      <div className="settings-hero">
        <div className="settings-hero-copy">
          <span className="settings-eyebrow">Admin control center</span>
          <h1>Settings</h1>
          <p>Manage system configuration and personal workspace preferences from one clean control panel.</p>
        </div>

        <div className="settings-hero-actions">
          <button className="btn btn-secondary" type="button" onClick={loadSettings} disabled={saving}>
            Refresh Data
          </button>
          <button className="btn btn-primary" type="button" onClick={handleSaveCurrent} disabled={saving || !currentDirty}>
            {saving ? 'Saving...' : isPreferencesTab ? 'Save Preferences' : 'Save Settings'}
          </button>
        </div>
      </div>

      <div className="settings-summary-grid">
        {renderSummaryCard('System Sections', '4 areas', 'General, notifications, security, appearance', 'primary')}
        {renderSummaryCard('Current Scope', currentTabMeta.label, currentTabMeta.description, 'info')}
        {renderSummaryCard('Unsaved Changes', currentDirty ? 'Pending' : 'All saved', currentDirty ? 'Changes are ready to be saved' : 'No unsaved changes in this section', currentDirty ? 'warning' : 'success')}
        {renderSummaryCard('Last Sync', lastSyncedAt ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—', 'Latest successful load/save timestamp', 'neutral')}
      </div>

      {error ? <div className="settings-inline-alert warning">{error}</div> : null}

      {notice ? (
        <div className={`notification-message ${notice.type === 'success' ? 'success' : 'error'}`}>
          {notice.text}
        </div>
      ) : null}

      <div className="settings-workspace">
        <aside className="settings-sidebar">
          <div className="settings-sidebar-head">
            <h2>Sections</h2>
            <span>{TAB_CONFIG.length} tabs</span>
          </div>

          <div className="settings-tabs settings-tabs-vertical">
            {TAB_CONFIG.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`tab-button ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <span className="tab-icon" aria-hidden="true">{tab.icon}</span>
                <span className="tab-copy">
                  <strong>{tab.label}</strong>
                  <small>{tab.description}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="settings-container">
          <div className="settings-panel-header">
            <div>
              <span className="settings-panel-kicker">{currentTabMeta.icon} Active section</span>
              <h2>{currentTabMeta.title}</h2>
              <p>{currentTabMeta.description}</p>
            </div>
            <span className="settings-panel-accent" style={{ background: currentTabMeta.accent }} />
          </div>

          <div className="settings-content">{renderActiveTabContent()}</div>

          <div className="settings-actions">
            <div className="settings-actions-copy">
              <strong>{currentDirty ? 'Unsaved changes detected' : 'Everything is up to date'}</strong>
              <span>
                {isPreferencesTab
                  ? 'These changes apply only to your account preferences.'
                  : 'These changes affect platform-wide admin settings.'}
              </span>
            </div>

            <div className="settings-actions-controls">
              <button className="btn btn-secondary" type="button" onClick={handleResetCurrent} disabled={saving || !currentDirty}>
                Reset Section
              </button>
              <button className="btn btn-primary" type="button" onClick={handleSaveCurrent} disabled={saving || !currentDirty}>
                {saving ? 'Saving...' : isPreferencesTab ? 'Save Preferences' : 'Save Changes'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Settings;