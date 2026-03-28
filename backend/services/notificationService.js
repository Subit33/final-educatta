const db = require('../config/db');
const { sendEmail } = require('./email');

const parseBoolean = (value, fallback = true) => {
  if (value === null || value === undefined || value === '') return fallback;
  if (typeof value === 'boolean') return value;

  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;

  return fallback;
};

const isSystemNotificationEnabled = async (settingKey, fallback = true) => {
  if (!settingKey) return fallback;

  const result = await db.query(
    `
      SELECT setting_value
      FROM public.system_settings
      WHERE setting_key = $1
      LIMIT 1
    `,
    [`notification_${settingKey}`]
  );

  if (!result.rows.length) return fallback;
  return parseBoolean(result.rows[0].setting_value, fallback);
};

const isUserPreferenceEnabled = async (userId, preferenceKey, fallback = true) => {
  if (!userId || !preferenceKey) return fallback;

  const result = await db.query(
    `
      SELECT preferences ->> $2 AS preference_value
      FROM public.users
      WHERE id = $1
      LIMIT 1
    `,
    [userId, preferenceKey]
  );

  if (!result.rows.length) return fallback;
  return parseBoolean(result.rows[0].preference_value, fallback);
};

const createInAppNotification = async ({ userId, title, message, type = 'info' }) => {
  if (!userId || !title || !message) return null;

  const result = await db.query(
    `
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES ($1, $2, $3, $4)
      RETURNING id, user_id, title, message, type, is_read, created_at
    `,
    [userId, title, message, type]
  );

  return result.rows[0] || null;
};

const sendUserEmailNotification = async ({
  userId,
  to,
  subject,
  text,
  html,
  systemSettingKey = 'email_notifications',
  userPreferenceKey = 'email_notifications'
}) => {
  if (!to || !subject) {
    return { sent: false, reason: 'Missing required email fields' };
  }

  const [systemEnabled, userEnabled] = await Promise.all([
    isSystemNotificationEnabled(systemSettingKey, true),
    isUserPreferenceEnabled(userId, userPreferenceKey, true)
  ]);

  if (!systemEnabled) {
    return { sent: false, reason: `System setting notification_${systemSettingKey} is disabled` };
  }

  if (!userEnabled) {
    return { sent: false, reason: `User preference ${userPreferenceKey} is disabled` };
  }

  return sendEmail({ to, subject, text, html });
};

module.exports = {
  isSystemNotificationEnabled,
  isUserPreferenceEnabled,
  createInAppNotification,
  sendUserEmailNotification
};
