const jwt = require('jsonwebtoken');
const db = require('../config/db');

const authenticate = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const userQuery = 'SELECT * FROM public.users WHERE id = $1';
    const result = await db.query(userQuery, [decoded.id]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid token.' });
    }
    
    const user = result.rows[0];

    if (user.status && user.status !== 'active') {
      return res.status(403).json({ message: 'Account is inactive.' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({ message: 'Invalid token.' });
  }
};

module.exports = authenticate;