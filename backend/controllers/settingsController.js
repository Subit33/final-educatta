// controllers/settingsController.js
const db = require('../config/db');

// Get public general settings
const getPublicGeneralSettings = async (req, res) => {
  try {
    const query = `
      SELECT setting_key, setting_value
      FROM public.system_settings
      WHERE setting_key LIKE 'general_%'
      ORDER BY setting_key
    `;

    const result = await db.query(query);

    const settings = {
      site_name: 'EduCatta',
      site_description: 'Educational Management System',
      contact_email: 'admin@educatta.com',
      timezone: 'UTC',
      date_format: 'DD/MM/YYYY',
      time_format: '24h'
    };

    result.rows.forEach((setting) => {
      settings[setting.setting_key.replace('general_', '')] = setting.setting_value;
    });

    res.json({ general: settings });
  } catch (error) {
    console.error('Error fetching public general settings:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all system settings
const getSettings = async (req, res) => {
  try {
    const query = `
      SELECT * FROM public.system_settings
      ORDER BY setting_key
    `;
    
    const result = await db.query(query);
    
    // Group settings by category
    const settings = {
      general: {},
      notifications: {},
      security: {},
      appearance: {}
    };
    
    result.rows.forEach(setting => {
      if (setting.setting_key.startsWith('general_')) {
        settings.general[setting.setting_key.replace('general_', '')] = setting.setting_value;
      } else if (setting.setting_key.startsWith('notification_')) {
        settings.notifications[setting.setting_key.replace('notification_', '')] = setting.setting_value;
      } else if (setting.setting_key.startsWith('security_')) {
        settings.security[setting.setting_key.replace('security_', '')] = setting.setting_value;
      } else if (setting.setting_key.startsWith('appearance_')) {
        settings.appearance[setting.setting_key.replace('appearance_', '')] = setting.setting_value;
      }
    });
    
    res.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update settings
const updateSettings = async (req, res) => {
  try {
    const { settings } = req.body;
    
    // Start transaction
    await db.query('BEGIN');
    
    try {
      for (const [category, categorySettings] of Object.entries(settings)) {
        for (const [key, value] of Object.entries(categorySettings)) {
          const settingKey = `${category}_${key}`;
          
          // Check if setting exists
          const checkQuery = 'SELECT * FROM public.system_settings WHERE setting_key = $1';
          const checkResult = await db.query(checkQuery, [settingKey]);
          
          if (checkResult.rows.length > 0) {
            // Update existing setting
            const updateQuery = `
              UPDATE public.system_settings 
              SET setting_value = $1, updated_at = NOW()
              WHERE setting_key = $2
            `;
            await db.query(updateQuery, [value, settingKey]);
          } else {
            // Insert new setting
            const insertQuery = `
              INSERT INTO public.system_settings (setting_key, setting_value)
              VALUES ($1, $2)
            `;
            await db.query(insertQuery, [settingKey, value]);
          }
        }
      }
      
      await db.query('COMMIT');
      
      res.json({
        message: 'Settings updated successfully'
      });
    } catch (error) {
      await db.query('ROLLBACK');
      console.error('Error updating settings:', error);
      res.status(500).json({ message: 'Server error' });
    }
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get user preferences
const getUserPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const query = `
      SELECT preferences FROM public.users
      WHERE id = $1
    `;
    
    const result = await db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(result.rows[0].preferences || {});
  } catch (error) {
    console.error('Error fetching user preferences:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update user preferences
const updateUserPreferences = async (req, res) => {
  try {
    const userId = req.user.id;
    const { preferences } = req.body;
    
    const query = `
      UPDATE public.users 
      SET preferences = $1, updated_at = NOW()
      WHERE id = $2
    `;
    
    await db.query(query, [preferences, userId]);
    
    res.json({
      message: 'User preferences updated successfully'
    });
  } catch (error) {
    console.error('Error updating user preferences:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getPublicGeneralSettings,
  getSettings,
  updateSettings,
  getUserPreferences,
  updateUserPreferences
};