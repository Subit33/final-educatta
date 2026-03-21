const router = require('express').Router();
const express = require('express');
const { stripeWebhook } = require('../controllers/paymentController');

router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

module.exports = router;
