require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./config/db'); 
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const teacherRoutes = require('./routes/teachers');
const adminRoutes = require('./routes/admin');
const settingsRoutes = require('./routes/settings');
const paymentRoutes = require('./routes/payments');
const { ensureRbacSchema } = require('./services/rbac');

const app = express();
const PORT = process.env.PORT || 5001;
const uploadsDir = path.join(__dirname, 'uploads');

ensureRbacSchema().catch((error) => {
  console.error('RBAC bootstrap failed:', error);
});

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/$/, '');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const wildcardToRegex = (pattern) => {
  const normalized = normalizeOrigin(pattern);
  if (!normalized.includes('*')) {
    return null;
  }

  const regexPattern = `^${normalized.split('*').map(escapeRegex).join('.*')}$`;
  return new RegExp(regexPattern);
};

const parseOrigins = (...values) => values
  .flatMap((value) => String(value || '').split(','))
  .map(normalizeOrigin)
  .filter(Boolean);

// const allowedOrigins = parseOrigins(
//   'http://localhost:3000',
//   process.env.FRONTEND_URL,
//   process.env.CORS_ALLOWED_ORIGINS
// );

const allowedOrigins = parseOrigins(
  'http://localhost:3000',
  'https://educatta-frontend2.vercel.app',
  'https://educatta-frontend2-*.vercel.app',
  process.env.FRONTEND_URL,
  process.env.CORS_ALLOWED_ORIGINS
);

const allowedOriginRegexes = allowedOrigins
  .map(wildcardToRegex)
  .filter(Boolean);

const isOriginAllowed = (origin) => {
  const normalizedOrigin = normalizeOrigin(origin);

  if (allowedOrigins.includes(normalizedOrigin)) {
    return true;
  }

  return allowedOriginRegexes.some((regex) => regex.test(normalizedOrigin));
};

// Middleware
const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// Stripe webhook requires raw request body for signature verification.
app.use('/api/payments', paymentRoutes);

app.use(express.json());

app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).json({ status: 'error', message: 'Database unavailable' });
  }
});

app.get('/api/test', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM users');
    res.json({
      message: 'API and DB are working ✅',
      users: result.rows, // all user rows from DB
    });
  } catch (error) {
    console.error('Database connection or query error:', error);
    res.status(500).json({
      message: 'Database query failed ❌',
      error: error.message,
    });
  }
});

app.use((error, req, res, next) => {
  if (error && error.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ message: 'Request blocked by CORS policy' });
  }

  return next(error);
});


// Start server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
