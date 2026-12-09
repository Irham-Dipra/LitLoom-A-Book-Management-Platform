// Shared sign-in checks.
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { JWT_SECRET } = require('../config/jwt');

// Any signed-in user. Sets req.user to the token payload ({ id, email, demo? }).
const requireAuth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

// Signed-in moderators only.
const requireModerator = (req, res, next) => {
  requireAuth(req, res, async () => {
    try {
      const result = await pool.query('SELECT 1 FROM moderator_accounts WHERE user_id = $1', [req.user.id]);
      if (result.rows.length === 0) {
        return res.status(403).json({ success: false, message: 'Access denied. Moderator privileges required.' });
      }
      next();
    } catch (error) {
      console.error('Moderator check failed:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  });
};

module.exports = { requireAuth, requireModerator };
