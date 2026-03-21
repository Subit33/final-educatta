const express = require('express');
const router = express.Router();
const { getPublicGeneralSettings } = require('../controllers/settingsController');

router.get('/general', getPublicGeneralSettings);

module.exports = router;