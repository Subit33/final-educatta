import React, { useEffect, useMemo, useState } from 'react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import '../styles/Settings.css';

const DEFAULT_SYSTEM_SETTINGS = {
  general: {
    site_name: 'EduCatta',
    site_description: 'Educational Management System',
    contact_email: 'admin@educatta.com',
    timezone: 'UTC',
    date_format: 'DD/MM/YYYY',
    time_format: '24h',
    wwcc_document_url: '',
    wwcc_document_name: ''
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
  },
  onboarding: {
    module_timer_seconds: '60',
    module_default_video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    module_warning_title: 'Before you begin',
    module_warning_lead: 'The module quiz decides whether your onboarding can continue.',
    module_warning_note: 'Take your time with each page. Every quiz question is based on the content in these modules.',
    module_warning_rules_json: '[\n  "Pass mark: You must score 85% or above.",\n  "Attempt limit: You have a maximum of 3 attempts.",\n  "If all attempts are failed: Your application is permanently denied and your account is locked."\n]',
    modules_sections_json: '',
    quiz_pass_mark: '85',
    quiz_max_attempts: '3',
    quiz_page_eyebrow: 'Final onboarding step',
    quiz_page_title: 'Module Knowledge Quiz',
    quiz_rule_pass_title: 'Pass mark is {passMark}%',
    quiz_rule_pass_body: 'Score {passMark}% or above to continue your onboarding and unlock the milestones stage.',
    quiz_rule_attempt_title: '{attemptsLeft} attempt(s) remaining',
    quiz_rule_attempt_body: 'You are allowed a maximum of {maxAttempts} attempts total. You have used {attemptsUsed} so far.',
    quiz_rule_lock_title: 'Failure means your application is permanently denied',
    quiz_rule_lock_body: 'If all {maxAttempts} attempts are failed, your account will be locked with no appeal. Take your time — the quiz is based entirely on the modules you just read.',
    quiz_final_warning_text: 'This is your final attempt. If you do not pass with {passMark}%, your application will be permanently denied. Take your time.',
    quiz_questions_label: '{totalQuestions} questions — answer all before submitting',
    quiz_questions_json: '',
    lockout_email_subject: '',
    lockout_email_html: '',
    lockout_email_text: ''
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
    key: 'onboarding',
    label: 'Onboarding',
    icon: '🧭',
    description: 'Teacher modules, quiz logic, and lockout messaging.',
    title: 'Onboarding Configuration',
    accent: 'var(--admin-primary-dark)'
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

const parseJsonArray = (rawValue, fallback = []) => {
  if (!rawValue || !String(rawValue).trim()) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(String(rawValue));
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (_error) {
    return fallback;
  }
};

const toPrettyJson = (value) => JSON.stringify(value, null, 2);

const moveItem = (array, index, direction) => {
  const next = [...array];
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};

const downloadJson = (filename, data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

const normalizeQuizQuestions = (rawValue) => {
  const fallbackQuestions = [
    {
      id: 'q1',
      prompt: 'Sample question',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctIndex: 0
    }
  ];

  const parsed = parseJsonArray(rawValue, []);
  if (!parsed.length) {
    return fallbackQuestions;
  }

  const normalized = parsed
    .map((question, index) => {
      const options = Array.isArray(question?.options)
        ? question.options.map((option) => String(option || ''))
        : ['Option A', 'Option B'];
      const correctIndex = Number(question?.correctIndex);

      return {
        id: String(question?.id || `q${index + 1}`),
        prompt: String(question?.prompt || ''),
        options: options.length >= 2 ? options : ['Option A', 'Option B'],
        correctIndex: Number.isInteger(correctIndex) ? correctIndex : 0
      };
    })
    .filter(Boolean);

  return normalized.length ? normalized : fallbackQuestions;
};

const normalizeModuleSections = (rawValue) => {
  const parsed = parseJsonArray(rawValue, []);
  if (!parsed.length) {
    return [];
  }

  return parsed.map((section) => ({
    title: String(section?.title || ''),
    description: String(section?.description || ''),
    icon: String(section?.icon || 'fa-solid fa-book-open'),
    accent: String(section?.accent || 'sky'),
    pages: (Array.isArray(section?.pages) ? section.pages : []).map((page) => ({
      title: String(page?.title || ''),
      videoUrl: String(page?.videoUrl || ''),
      paragraphs: Array.isArray(page?.paragraphs) ? page.paragraphs.map((item) => String(item || '')) : [],
      highlights: Array.isArray(page?.highlights) ? page.highlights.map((item) => String(item || '')) : []
    }))
  }));
};

const Settings = () => {
  const { refreshSettings } = useSiteSettings();
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [systemSettings, setSystemSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [initialSystemSettings, setInitialSystemSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [userPreferences, setUserPreferences] = useState(DEFAULT_USER_PREFERENCES);
  const [initialUserPreferences, setInitialUserPreferences] = useState(DEFAULT_USER_PREFERENCES);

  useEffect(() => {
    loadSettings();
  }, []);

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

  const warningRules = useMemo(
    () => parseJsonArray(systemSettings.onboarding.module_warning_rules_json, []),
    [systemSettings.onboarding.module_warning_rules_json]
  );

  const quizQuestions = useMemo(
    () => normalizeQuizQuestions(systemSettings.onboarding.quiz_questions_json),
    [systemSettings.onboarding.quiz_questions_json]
  );

  const moduleSections = useMemo(
    () => normalizeModuleSections(systemSettings.onboarding.modules_sections_json),
    [systemSettings.onboarding.modules_sections_json]
  );

  const setOnboardingJson = (key, nextValue) => {
    handleSystemSettingChange('onboarding', key, toPrettyJson(nextValue));
  };

  const updateWarningRule = (index, value) => {
    const nextRules = [...warningRules];
    nextRules[index] = value;
    setOnboardingJson('module_warning_rules_json', nextRules);
  };

  const addWarningRule = () => {
    setOnboardingJson('module_warning_rules_json', [...warningRules, 'New rule']);
  };

  const removeWarningRule = (index) => {
    const nextRules = warningRules.filter((_, currentIndex) => currentIndex !== index);
    setOnboardingJson('module_warning_rules_json', nextRules);
  };

  const updateQuizQuestion = (index, updater) => {
    const nextQuestions = [...quizQuestions];
    nextQuestions[index] = updater(nextQuestions[index]);
    setOnboardingJson('quiz_questions_json', nextQuestions);
  };

  const addQuizQuestion = () => {
    const nextQuestions = [
      ...quizQuestions,
      {
        id: `q${quizQuestions.length + 1}`,
        prompt: '',
        options: ['Option A', 'Option B'],
        correctIndex: 0
      }
    ];
    setOnboardingJson('quiz_questions_json', nextQuestions);
  };

  const removeQuizQuestion = (index) => {
    const nextQuestions = quizQuestions.filter((_, currentIndex) => currentIndex !== index);
    setOnboardingJson('quiz_questions_json', nextQuestions);
  };

  const addQuizOption = (questionIndex) => {
    updateQuizQuestion(questionIndex, (question) => ({
      ...question,
      options: [...question.options, `Option ${String.fromCharCode(65 + question.options.length)}`]
    }));
  };

  const removeQuizOption = (questionIndex, optionIndex) => {
    updateQuizQuestion(questionIndex, (question) => {
      const nextOptions = question.options.filter((_, currentIndex) => currentIndex !== optionIndex);
      const nextCorrect = question.correctIndex >= nextOptions.length ? Math.max(0, nextOptions.length - 1) : question.correctIndex;
      return {
        ...question,
        options: nextOptions.length >= 2 ? nextOptions : ['Option A', 'Option B'],
        correctIndex: nextCorrect
      };
    });
  };

  const updateModuleSection = (sectionIndex, updater) => {
    const nextSections = [...moduleSections];
    nextSections[sectionIndex] = updater(nextSections[sectionIndex]);
    setOnboardingJson('modules_sections_json', nextSections);
  };

  const addModuleSection = () => {
    const nextSections = [
      ...moduleSections,
      {
        title: '',
        description: '',
        icon: 'fa-solid fa-book-open',
        accent: 'sky',
        pages: []
      }
    ];
    setOnboardingJson('modules_sections_json', nextSections);
  };

  const removeModuleSection = (sectionIndex) => {
    const nextSections = moduleSections.filter((_, currentIndex) => currentIndex !== sectionIndex);
    setOnboardingJson('modules_sections_json', nextSections);
  };

  const addModulePage = (sectionIndex) => {
    updateModuleSection(sectionIndex, (section) => ({
      ...section,
      pages: [
        ...section.pages,
        {
          title: '',
          videoUrl: '',
          paragraphs: [''],
          highlights: ['']
        }
      ]
    }));
  };

  const removeModulePage = (sectionIndex, pageIndex) => {
    updateModuleSection(sectionIndex, (section) => ({
      ...section,
      pages: section.pages.filter((_, currentIndex) => currentIndex !== pageIndex)
    }));
  };

  const moveWarningRule = (index, direction) => {
    setOnboardingJson('module_warning_rules_json', moveItem(warningRules, index, direction));
  };

  const moveQuizQuestion = (index, direction) => {
    setOnboardingJson('quiz_questions_json', moveItem(quizQuestions, index, direction));
  };

  const moveModuleSection = (index, direction) => {
    setOnboardingJson('modules_sections_json', moveItem(moduleSections, index, direction));
  };

  const moveModulePage = (sectionIndex, pageIndex, direction) => {
    updateModuleSection(sectionIndex, (section) => ({
      ...section,
      pages: moveItem(section.pages, pageIndex, direction)
    }));
  };

  const importJsonFile = (event, onSuccess) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        onSuccess(parsed);
      } catch (_err) {
        toast.error('Invalid JSON file. Please check the file and try again.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleResetCurrent = () => {
    if (isPreferencesTab) {
      setUserPreferences(initialUserPreferences);
      toast.success('Unsaved preference changes were reset.');
      return;
    }

    setSystemSettings(initialSystemSettings);
    toast.success('Unsaved system changes were reset.');
  };

  const saveSystemSettings = async () => {
    if (activeTab === 'onboarding') {
      const rulesRaw = systemSettings.onboarding.module_warning_rules_json;
      const sectionsRaw = systemSettings.onboarding.modules_sections_json;
      const questionsRaw = systemSettings.onboarding.quiz_questions_json;

      try {
        if (rulesRaw && rulesRaw.trim()) {
          const rulesParsed = JSON.parse(rulesRaw);
          if (!Array.isArray(rulesParsed)) {
            toast.error('Warning rules must be a JSON array of strings.');
            return;
          }
        }

        if (sectionsRaw && sectionsRaw.trim()) {
          const sectionsParsed = JSON.parse(sectionsRaw);
          if (!Array.isArray(sectionsParsed)) {
            toast.error('Module sections must be a JSON array.');
            return;
          }
        }

        if (questionsRaw && questionsRaw.trim()) {
          const questionsParsed = JSON.parse(questionsRaw);
          if (!Array.isArray(questionsParsed)) {
            toast.error('Quiz questions must be a JSON array.');
            return;
          }
        }
      } catch (_error) {
        toast.error('Invalid JSON in onboarding fields. Please fix and save again.');
        return;
      }
    }

    setSaving(true);
    try {
      await api.put('/admin/settings', { settings: systemSettings });
      await refreshSettings();
      setInitialSystemSettings(systemSettings);
      setLastSyncedAt(new Date());
      toast.success('System settings saved successfully.');
    } catch (saveError) {
      console.error('Error saving settings:', saveError);
      toast.error('Failed to save system settings.');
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
      toast.success('User preferences saved successfully.');
    } catch (saveError) {
      console.error('Error saving preferences:', saveError);
      toast.error('Failed to save user preferences.');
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

  const renderOnboardingSettings = () => (
    <div className="settings-panel-grid">
        {renderTextInput({
          id: 'module_timer_seconds',
          label: 'Module Timer Seconds',
          type: 'number',
          min: '1',
          max: '600',
          hint: 'Required timer per module page before Next is unlocked.',
          value: systemSettings.onboarding.module_timer_seconds,
          onChange: (value) => handleSystemSettingChange('onboarding', 'module_timer_seconds', value)
        })}
        {renderTextInput({
          id: 'module_default_video_url',
          label: 'Default Module Video URL',
          hint: 'Fallback video URL when a module page has no video configured.',
          value: systemSettings.onboarding.module_default_video_url,
          onChange: (value) => handleSystemSettingChange('onboarding', 'module_default_video_url', value)
        })}
        {renderTextInput({
          id: 'quiz_pass_mark',
          label: 'Quiz Pass Mark (%)',
          type: 'number',
          min: '1',
          max: '100',
          hint: 'Minimum score required to pass the module quiz.',
          value: systemSettings.onboarding.quiz_pass_mark,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_pass_mark', value)
        })}
        {renderTextInput({
          id: 'quiz_max_attempts',
          label: 'Quiz Max Attempts',
          type: 'number',
          min: '1',
          max: '10',
          hint: 'Maximum allowed attempts before account lockout.',
          value: systemSettings.onboarding.quiz_max_attempts,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_max_attempts', value)
        })}
        {renderTextInput({
          id: 'quiz_page_eyebrow',
          label: 'Quiz Page Eyebrow',
          hint: 'Small label above the quiz page heading.',
          value: systemSettings.onboarding.quiz_page_eyebrow,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_page_eyebrow', value)
        })}
        {renderTextInput({
          id: 'quiz_page_title',
          label: 'Quiz Page Title',
          hint: 'Main heading shown on the teacher quiz page.',
          value: systemSettings.onboarding.quiz_page_title,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_page_title', value)
        })}
        {renderTextInput({
          id: 'quiz_rule_pass_title',
          label: 'Quiz Rule: Pass Title',
          hint: 'Supports {passMark}.',
          value: systemSettings.onboarding.quiz_rule_pass_title,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_rule_pass_title', value)
        })}
        {renderTextArea({
          id: 'quiz_rule_pass_body',
          label: 'Quiz Rule: Pass Body',
          hint: 'Supports {passMark}.',
          value: systemSettings.onboarding.quiz_rule_pass_body,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_rule_pass_body', value),
          rows: 2
        })}
        {renderTextInput({
          id: 'quiz_rule_attempt_title',
          label: 'Quiz Rule: Attempts Title',
          hint: 'Supports {attemptsLeft}, {maxAttempts}, {attemptsUsed}.',
          value: systemSettings.onboarding.quiz_rule_attempt_title,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_rule_attempt_title', value)
        })}
        {renderTextArea({
          id: 'quiz_rule_attempt_body',
          label: 'Quiz Rule: Attempts Body',
          hint: 'Supports {attemptsLeft}, {maxAttempts}, {attemptsUsed}.',
          value: systemSettings.onboarding.quiz_rule_attempt_body,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_rule_attempt_body', value),
          rows: 2
        })}
        {renderTextInput({
          id: 'quiz_rule_lock_title',
          label: 'Quiz Rule: Lock Title',
          hint: 'Supports {maxAttempts}.',
          value: systemSettings.onboarding.quiz_rule_lock_title,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_rule_lock_title', value)
        })}
        {renderTextArea({
          id: 'quiz_rule_lock_body',
          label: 'Quiz Rule: Lock Body',
          hint: 'Supports {maxAttempts}.',
          value: systemSettings.onboarding.quiz_rule_lock_body,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_rule_lock_body', value),
          rows: 2
        })}
        {renderTextArea({
          id: 'quiz_final_warning_text',
          label: 'Quiz Final Attempt Warning Text',
          hint: 'Shown when only one attempt remains. Supports {passMark}.',
          value: systemSettings.onboarding.quiz_final_warning_text,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_final_warning_text', value),
          rows: 2
        })}
        {renderTextInput({
          id: 'quiz_questions_label',
          label: 'Quiz Questions Label',
          hint: 'Supports {totalQuestions}.',
          value: systemSettings.onboarding.quiz_questions_label,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_questions_label', value)
        })}
        {renderTextInput({
          id: 'module_warning_title',
          label: 'Module Warning Title',
          hint: 'Primary heading shown in the modules warning panel.',
          value: systemSettings.onboarding.module_warning_title,
          onChange: (value) => handleSystemSettingChange('onboarding', 'module_warning_title', value)
        })}
        {renderTextArea({
          id: 'module_warning_lead',
          label: 'Module Warning Lead',
          hint: 'Short intro sentence in the warning panel.',
          value: systemSettings.onboarding.module_warning_lead,
          onChange: (value) => handleSystemSettingChange('onboarding', 'module_warning_lead', value),
          rows: 2
        })}
        {renderTextArea({
          id: 'module_warning_note',
          label: 'Module Warning Note',
          hint: 'Closing note shown beneath warning rules.',
          value: systemSettings.onboarding.module_warning_note,
          onChange: (value) => handleSystemSettingChange('onboarding', 'module_warning_note', value),
          rows: 2
        })}

        <div className="settings-field wide">
          <div className="settings-field-top">
            <label>Module Warning Rules</label>
            <span>Manage warning bullets shown to teachers before quiz access.</span>
          </div>
          <div className="settings-builder-toolbar">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadJson('warning-rules.json', warningRules)}>Export JSON</button>
            <label className="btn btn-secondary btn-sm settings-import-label">
              Import JSON
              <input
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={(e) => importJsonFile(e, (parsed) => {
                  if (Array.isArray(parsed)) {
                    setOnboardingJson('module_warning_rules_json', parsed);
                    toast.success('Warning rules imported.');
                  } else {
                    toast.error('File must be a JSON array of strings.');
                  }
                })}
              />
            </label>
          </div>
          <div className="settings-list-builder">
            {warningRules.map((rule, index) => (
              <div className="settings-list-row" key={
                'warning-rule-' + (index + 1)
              }>
                <div className="settings-reorder-btns">
                  <button type="button" className="settings-icon-btn" onClick={() => moveWarningRule(index, 'up')} disabled={index === 0} title="Move up">↑</button>
                  <button type="button" className="settings-icon-btn" onClick={() => moveWarningRule(index, 'down')} disabled={index === warningRules.length - 1} title="Move down">↓</button>
                </div>
                <input
                  type="text"
                  value={rule}
                  onChange={(event) => updateWarningRule(index, event.target.value)}
                  placeholder={
                    'Rule ' + (index + 1)
                  }
                />
                <button type="button" className="btn btn-secondary" onClick={() => removeWarningRule(index)}>Remove</button>
              </div>
            ))}
          </div>
          <div>
            <button type="button" className="btn btn-secondary" onClick={addWarningRule}>Add Rule</button>
          </div>
        </div>

        <div className="settings-field wide">
          <div className="settings-field-top">
            <label>Quiz Questions Builder</label>
            <span>Create and edit quiz questions without writing JSON.</span>
          </div>
          <div className="settings-builder-toolbar">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadJson('quiz-questions.json', quizQuestions)}>Export JSON</button>
            <label className="btn btn-secondary btn-sm settings-import-label">
              Import JSON
              <input
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={(e) => importJsonFile(e, (parsed) => {
                  if (Array.isArray(parsed)) {
                    setOnboardingJson('quiz_questions_json', parsed);
                    toast.success('Quiz questions imported.');
                  } else {
                    toast.error('File must be a JSON array of question objects.');
                  }
                })}
              />
            </label>
          </div>
          <div className="settings-question-builder">
            {quizQuestions.map((question, questionIndex) => (
              <div className="settings-question-card" key={
                'question-' + (questionIndex + 1)
              }>
                <div className="settings-question-head">
                  <strong>Question {questionIndex + 1}</strong>
                  <div className="settings-card-actions">
                    <button type="button" className="settings-icon-btn" onClick={() => moveQuizQuestion(questionIndex, 'up')} disabled={questionIndex === 0} title="Move up">↑</button>
                    <button type="button" className="settings-icon-btn" onClick={() => moveQuizQuestion(questionIndex, 'down')} disabled={questionIndex === quizQuestions.length - 1} title="Move down">↓</button>
                    <button type="button" className="btn btn-secondary" onClick={() => removeQuizQuestion(questionIndex)}>Remove</button>
                  </div>
                </div>

                <label htmlFor={
                  'quiz-question-id-' + questionIndex
                }>Question ID</label>
                <input
                  id={
                    'quiz-question-id-' + questionIndex
                  }
                  type="text"
                  value={question.id}
                  onChange={(event) => updateQuizQuestion(questionIndex, (current) => ({ ...current, id: event.target.value }))}
                />

                <label htmlFor={
                  'quiz-question-prompt-' + questionIndex
                }>Prompt</label>
                <textarea
                  id={
                    'quiz-question-prompt-' + questionIndex
                  }
                  rows={2}
                  value={question.prompt}
                  onChange={(event) => updateQuizQuestion(questionIndex, (current) => ({ ...current, prompt: event.target.value }))}
                />

                <div className="settings-option-list">
                  {question.options.map((option, optionIndex) => (
                    <div className="settings-list-row" key={
                      'question-' + (questionIndex + 1) + '-option-' + (optionIndex + 1)
                    }>
                      <input
                        type="text"
                        value={option}
                        onChange={(event) => updateQuizQuestion(questionIndex, (current) => {
                          const nextOptions = [...current.options];
                          nextOptions[optionIndex] = event.target.value;
                          return { ...current, options: nextOptions };
                        })}
                        placeholder={
                          'Option ' + String.fromCharCode(65 + optionIndex)
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => removeQuizOption(questionIndex, optionIndex)}
                        disabled={question.options.length <= 2}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div className="settings-question-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => addQuizOption(questionIndex)}>Add Option</button>
                  <div className="settings-correct-index">
                    <label htmlFor={
                      'quiz-question-correct-' + questionIndex
                    }>Correct Option</label>
                    <select
                      id={
                        'quiz-question-correct-' + questionIndex
                      }
                      value={question.correctIndex}
                      onChange={(event) => updateQuizQuestion(questionIndex, (current) => ({
                        ...current,
                        correctIndex: Number(event.target.value)
                      }))}
                    >
                      {question.options.map((_, optionIndex) => (
                        <option key={
                          'correct-index-' + (optionIndex + 1)
                        } value={optionIndex}>
                          {String.fromCharCode(65 + optionIndex)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div>
            <button type="button" className="btn btn-secondary" onClick={addQuizQuestion}>Add Question</button>
          </div>
        </div>

        <div className="settings-field wide">
          <div className="settings-field-top">
            <label>Module Sections Builder</label>
            <span>Create module sections and pages visually. Leave empty to use built-in defaults.</span>
          </div>
          <div className="settings-builder-toolbar">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadJson('module-sections.json', moduleSections)}>Export JSON</button>
            <label className="btn btn-secondary btn-sm settings-import-label">
              Import JSON
              <input
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={(e) => importJsonFile(e, (parsed) => {
                  if (Array.isArray(parsed)) {
                    setOnboardingJson('modules_sections_json', parsed);
                    toast.success('Module sections imported.');
                  } else {
                    toast.error('File must be a JSON array of section objects.');
                  }
                })}
              />
            </label>
          </div>
          <div className="settings-section-builder">
            {moduleSections.map((section, sectionIndex) => (
              <div className="settings-section-card" key={
                'module-section-' + (sectionIndex + 1)
              }>
                <div className="settings-question-head">
                  <strong>Section {sectionIndex + 1}: {section.title || 'Untitled'}</strong>
                  <div className="settings-card-actions">
                    <button type="button" className="settings-icon-btn" onClick={() => moveModuleSection(sectionIndex, 'up')} disabled={sectionIndex === 0} title="Move up">↑</button>
                    <button type="button" className="settings-icon-btn" onClick={() => moveModuleSection(sectionIndex, 'down')} disabled={sectionIndex === moduleSections.length - 1} title="Move down">↓</button>
                    <button type="button" className="btn btn-secondary" onClick={() => removeModuleSection(sectionIndex)}>Remove</button>
                  </div>
                </div>

                <div className="settings-two-col">
                  <div>
                    <label htmlFor={
                      'section-title-' + sectionIndex
                    }>Title</label>
                    <input
                      id={
                        'section-title-' + sectionIndex
                      }
                      type="text"
                      value={section.title}
                      onChange={(event) => updateModuleSection(sectionIndex, (current) => ({ ...current, title: event.target.value }))}
                    />
                  </div>
                  <div>
                    <label htmlFor={
                      'section-accent-' + sectionIndex
                    }>Accent</label>
                    <select
                      id={
                        'section-accent-' + sectionIndex
                      }
                      value={section.accent}
                      onChange={(event) => updateModuleSection(sectionIndex, (current) => ({ ...current, accent: event.target.value }))}
                    >
                      <option value="sea">sea</option>
                      <option value="sky">sky</option>
                      <option value="amber">amber</option>
                      <option value="rose">rose</option>
                    </select>
                  </div>
                </div>

                <label htmlFor={
                  'section-description-' + sectionIndex
                }>Description</label>
                <textarea
                  id={
                    'section-description-' + sectionIndex
                  }
                  rows={2}
                  value={section.description}
                  onChange={(event) => updateModuleSection(sectionIndex, (current) => ({ ...current, description: event.target.value }))}
                />

                <label htmlFor={
                  'section-icon-' + sectionIndex
                }>FontAwesome Icon Class</label>
                <input
                  id={
                    'section-icon-' + sectionIndex
                  }
                  type="text"
                  value={section.icon}
                  onChange={(event) => updateModuleSection(sectionIndex, (current) => ({ ...current, icon: event.target.value }))}
                />

                <div className="settings-page-builder">
                  {section.pages.map((page, pageIndex) => (
                    <div className="settings-page-card" key={
                      'section-' + (sectionIndex + 1) + '-page-' + (pageIndex + 1)
                    }>
                      <div className="settings-question-head">
                        <strong>Page {pageIndex + 1}: {page.title || 'Untitled'}</strong>
                        <div className="settings-card-actions">
                          <button type="button" className="settings-icon-btn" onClick={() => moveModulePage(sectionIndex, pageIndex, 'up')} disabled={pageIndex === 0} title="Move up">↑</button>
                          <button type="button" className="settings-icon-btn" onClick={() => moveModulePage(sectionIndex, pageIndex, 'down')} disabled={pageIndex === section.pages.length - 1} title="Move down">↓</button>
                          <button type="button" className="btn btn-secondary" onClick={() => removeModulePage(sectionIndex, pageIndex)}>Remove</button>
                        </div>
                      </div>

                      <label htmlFor={
                        'page-title-' + sectionIndex + '-' + pageIndex
                      }>Page Title</label>
                      <input
                        id={
                          'page-title-' + sectionIndex + '-' + pageIndex
                        }
                        type="text"
                        value={page.title}
                        onChange={(event) => updateModuleSection(sectionIndex, (current) => {
                          const nextPages = [...current.pages];
                          nextPages[pageIndex] = { ...nextPages[pageIndex], title: event.target.value };
                          return { ...current, pages: nextPages };
                        })}
                      />

                      <label htmlFor={
                        'page-video-' + sectionIndex + '-' + pageIndex
                      }>Video URL (optional)</label>
                      <input
                        id={
                          'page-video-' + sectionIndex + '-' + pageIndex
                        }
                        type="text"
                        value={page.videoUrl}
                        onChange={(event) => updateModuleSection(sectionIndex, (current) => {
                          const nextPages = [...current.pages];
                          nextPages[pageIndex] = { ...nextPages[pageIndex], videoUrl: event.target.value };
                          return { ...current, pages: nextPages };
                        })}
                      />

                      <label htmlFor={
                        'page-paragraphs-' + sectionIndex + '-' + pageIndex
                      }>Paragraphs (one per line)</label>
                      <textarea
                        id={
                          'page-paragraphs-' + sectionIndex + '-' + pageIndex
                        }
                        rows={4}
                        value={page.paragraphs.join('\n')}
                        onChange={(event) => updateModuleSection(sectionIndex, (current) => {
                          const nextPages = [...current.pages];
                          nextPages[pageIndex] = {
                            ...nextPages[pageIndex],
                            paragraphs: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean)
                          };
                          return { ...current, pages: nextPages };
                        })}
                      />

                      <label htmlFor={
                        'page-highlights-' + sectionIndex + '-' + pageIndex
                      }>Highlights (one per line)</label>
                      <textarea
                        id={
                          'page-highlights-' + sectionIndex + '-' + pageIndex
                        }
                        rows={3}
                        value={page.highlights.join('\n')}
                        onChange={(event) => updateModuleSection(sectionIndex, (current) => {
                          const nextPages = [...current.pages];
                          nextPages[pageIndex] = {
                            ...nextPages[pageIndex],
                            highlights: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean)
                          };
                          return { ...current, pages: nextPages };
                        })}
                      />
                    </div>
                  ))}
                </div>

                <button type="button" className="btn btn-secondary" onClick={() => addModulePage(sectionIndex)}>Add Page</button>
              </div>
            ))}
          </div>
          <div>
            <button type="button" className="btn btn-secondary" onClick={addModuleSection}>Add Section</button>
          </div>
        </div>

        {renderTextArea({
          id: 'module_warning_rules_json',
          label: 'Advanced: Warning Rules JSON',
          hint: 'Optional raw JSON override for rules.',
          value: systemSettings.onboarding.module_warning_rules_json,
          onChange: (value) => handleSystemSettingChange('onboarding', 'module_warning_rules_json', value),
          rows: 4
        })}
        {renderTextArea({
          id: 'modules_sections_json',
          label: 'Advanced: Modules Sections JSON',
          hint: 'Optional raw JSON override for full module structure.',
          value: systemSettings.onboarding.modules_sections_json,
          onChange: (value) => handleSystemSettingChange('onboarding', 'modules_sections_json', value),
          rows: 7
        })}
        {renderTextArea({
          id: 'quiz_questions_json',
          label: 'Advanced: Quiz Questions JSON',
          hint: 'Optional raw JSON override for quiz questions.',
          value: systemSettings.onboarding.quiz_questions_json,
          onChange: (value) => handleSystemSettingChange('onboarding', 'quiz_questions_json', value),
          rows: 7
        })}
        {renderTextInput({
          id: 'lockout_email_subject',
          label: 'Lockout Email Subject',
          hint: 'Optional custom subject for quiz lockout email.',
          value: systemSettings.onboarding.lockout_email_subject,
          onChange: (value) => handleSystemSettingChange('onboarding', 'lockout_email_subject', value)
        })}
        {renderTextArea({
          id: 'lockout_email_text',
          label: 'Lockout Email Text (Plain)',
          hint: 'Optional plain-text override. Supports {{firstName}}, {{passMark}}, {{maxAttempts}}, {{finalScore}}.',
          value: systemSettings.onboarding.lockout_email_text,
          onChange: (value) => handleSystemSettingChange('onboarding', 'lockout_email_text', value),
          rows: 5
        })}
        {renderTextArea({
          id: 'lockout_email_html',
          label: 'Lockout Email HTML',
          hint: 'Optional HTML override. Supports {{firstName}}, {{passMark}}, {{maxAttempts}}, {{finalScore}}, {{supportEmail}}.',
          value: systemSettings.onboarding.lockout_email_html,
          onChange: (value) => handleSystemSettingChange('onboarding', 'lockout_email_html', value),
          rows: 8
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
      case 'onboarding':
        return renderOnboardingSettings();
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
        {renderSummaryCard('System Sections', '5 areas', 'General, notifications, security, appearance, onboarding', 'primary')}
        {renderSummaryCard('Current Scope', currentTabMeta.label, currentTabMeta.description, 'info')}
        {renderSummaryCard('Unsaved Changes', currentDirty ? 'Pending' : 'All saved', currentDirty ? 'Changes are ready to be saved' : 'No unsaved changes in this section', currentDirty ? 'warning' : 'success')}
        {renderSummaryCard('Last Sync', lastSyncedAt ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—', 'Latest successful load/save timestamp', 'neutral')}
      </div>

      {error ? <div className="settings-inline-alert warning">{error}</div> : null}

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