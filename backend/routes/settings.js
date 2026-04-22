const express = require('express');
const router = express.Router();
const { getPublicGeneralSettings, getPublicOnboardingSettings } = require('../controllers/settingsController');

router.get('/general', getPublicGeneralSettings);
router.get('/onboarding', getPublicOnboardingSettings);

module.exports = router;