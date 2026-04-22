// controllers/settingsController.js
const db = require('../config/db');
const fs = require('fs');
const path = require('path');

const upsertSetting = async (settingKey, settingValue) => {
  const checkQuery = 'SELECT 1 FROM public.system_settings WHERE setting_key = $1';
  const checkResult = await db.query(checkQuery, [settingKey]);

  if (checkResult.rows.length > 0) {
    await db.query(
      `
        UPDATE public.system_settings
        SET setting_value = $1, updated_at = NOW()
        WHERE setting_key = $2
      `,
      [settingValue, settingKey]
    );
    return;
  }

  await db.query(
    `
      INSERT INTO public.system_settings (setting_key, setting_value)
      VALUES ($1, $2)
    `,
    [settingKey, settingValue]
  );
};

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
      time_format: '24h',
      wwcc_document_url: '',
      wwcc_document_name: ''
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

// Get public onboarding settings used by teacher modules/quiz UI
const getPublicOnboardingSettings = async (req, res) => {
  try {
    const publicKeys = [
      'onboarding_module_timer_seconds',
      'onboarding_module_default_video_url',
      'onboarding_module_warning_title',
      'onboarding_module_warning_lead',
      'onboarding_module_warning_note',
      'onboarding_module_warning_rules_json',
      'onboarding_modules_sections_json',
      'onboarding_quiz_pass_mark',
      'onboarding_quiz_max_attempts',
      'onboarding_quiz_page_eyebrow',
      'onboarding_quiz_page_title',
      'onboarding_quiz_rule_pass_title',
      'onboarding_quiz_rule_pass_body',
      'onboarding_quiz_rule_attempt_title',
      'onboarding_quiz_rule_attempt_body',
      'onboarding_quiz_rule_lock_title',
      'onboarding_quiz_rule_lock_body',
      'onboarding_quiz_final_warning_text',
      'onboarding_quiz_questions_label'
    ];

    const query = `
      SELECT setting_key, setting_value
      FROM public.system_settings
      WHERE setting_key = ANY($1::text[])
      ORDER BY setting_key
    `;

    const result = await db.query(query, [publicKeys]);

    const settings = {
      module_timer_seconds: '60',
      module_default_video_url: 'https://www.w3schools.com/html/mov_bbb.mp4',
      module_warning_title: 'Before you begin',
      module_warning_lead: 'The module quiz decides whether your onboarding can continue.',
      module_warning_note: 'Take your time with each page. Every quiz question is based on the content in these modules.',
      module_warning_rules_json: JSON.stringify([
        'Pass mark: You must score 85% or above.',
        'Attempt limit: You have a maximum of 3 attempts.',
        'If all attempts are failed: Your application is permanently denied and your account is locked.'
      ]),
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
      quiz_questions_label: '{totalQuestions} questions — answer all before submitting'
    };

    result.rows.forEach((setting) => {
      settings[setting.setting_key.replace('onboarding_', '')] = setting.setting_value;
    });

    res.json({ onboarding: settings });
  } catch (error) {
    console.error('Error fetching public onboarding settings:', error);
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
      appearance: {},
      onboarding: {}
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
      } else if (setting.setting_key.startsWith('onboarding_')) {
        settings.onboarding[setting.setting_key.replace('onboarding_', '')] = setting.setting_value;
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
          await upsertSetting(settingKey, value);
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

const uploadWwccDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'A WWCC document file is required.' });
    }

    const documentUrl = `/uploads/settings/wwcc/${req.file.filename}`;

    await db.query('BEGIN');

    try {
      await upsertSetting('general_wwcc_document_url', documentUrl);
      await upsertSetting('general_wwcc_document_name', req.file.originalname || req.file.filename);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }

    res.json({
      message: 'WWCC document uploaded successfully.',
      wwccDocumentUrl: documentUrl,
      wwccDocumentName: req.file.originalname || req.file.filename
    });
  } catch (error) {
    console.error('Error uploading WWCC document:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const removeWwccDocument = async (_req, res) => {
  try {
    const result = await db.query(
      `
        SELECT setting_key, setting_value
        FROM public.system_settings
        WHERE setting_key IN ('general_wwcc_document_url', 'general_wwcc_document_name')
      `
    );

    const currentSettings = result.rows.reduce((accumulator, row) => {
      accumulator[row.setting_key] = row.setting_value;
      return accumulator;
    }, {});

    const currentUrl = String(currentSettings.general_wwcc_document_url || '').trim();

    await db.query('BEGIN');

    try {
      await upsertSetting('general_wwcc_document_url', '');
      await upsertSetting('general_wwcc_document_name', '');
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }

    if (currentUrl.startsWith('/uploads/')) {
      const uploadsRoot = path.resolve(__dirname, '..', 'uploads');
      const documentPath = path.resolve(__dirname, '..', currentUrl.replace(/^\//, ''));

      if (documentPath.startsWith(uploadsRoot)) {
        try {
          await fs.promises.unlink(documentPath);
        } catch (fileError) {
          if (fileError.code !== 'ENOENT') {
            console.error('Error deleting WWCC document file:', fileError);
          }
        }
      }
    }

    res.json({ message: 'WWCC document removed successfully.' });
  } catch (error) {
    console.error('Error removing WWCC document:', error);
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
  getPublicOnboardingSettings,
  getSettings,
  updateSettings,
  uploadWwccDocument,
  removeWwccDocument,
  getUserPreferences,
  updateUserPreferences
};