require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./config/db'); 
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/students');
const teacherRoutes = require('./routes/teachers');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/admin', adminRoutes);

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


// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
