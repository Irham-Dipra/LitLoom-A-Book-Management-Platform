// Jobs run by the Vercel cron (see vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".
const express = require('express');
const pool = require('../db');
const router = express.Router();

const requireCron = (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.header('Authorization') !== `Bearer ${secret}`) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  next();
};

router.get('/daily', requireCron, async (req, res) => {
  const report = {};
  try {
    const reactivated = await pool.query('SELECT auto_reactivate_users() AS n');
    report.reactivated = reactivated.rows[0].n || 0;

    const cleaned = await pool.query(
      "DELETE FROM user_deactivation_history WHERE created_at < NOW() - INTERVAL '1 year'");
    report.historyRowsRemoved = cleaned.rowCount;

    const demo = await pool.query(
      "SELECT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'reset_demo_user') AS has_reset");
    if (demo.rows[0].has_reset) {
      await pool.query('SELECT reset_demo_user()');
      report.demoReset = true;
    }
    res.json({ success: true, ...report });
  } catch (error) {
    console.error('Daily job failed:', error);
    res.status(500).json({ success: false, message: error.message, ...report });
  }
});

module.exports = router;
