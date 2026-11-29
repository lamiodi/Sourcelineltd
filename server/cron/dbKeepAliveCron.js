const cron = require('node-cron');
const { pool } = require('../db');

// Supabase free-tier databases pause after ~7 days of inactivity. One tiny
// query per day keeps the project marked as active. Override the schedule
// with DB_KEEP_ALIVE_CRON (5-field cron expression, Africa/Lagos timezone).
const DEFAULT_SCHEDULE = '30 8 * * *'; // daily at 08:30

const runDbKeepAlive = async () => {
  try {
    const start = Date.now();
    await pool.query('SELECT 1');
    console.log(`[KeepAlive] Database touched in ${Date.now() - start}ms.`);
  } catch (err) {
    console.warn('[KeepAlive] Database keep-alive query failed:', err.message);
  }
};

const initDbKeepAlive = () => {
  let schedule = process.env.DB_KEEP_ALIVE_CRON || DEFAULT_SCHEDULE;
  if (!cron.validate(schedule)) {
    console.warn(`[KeepAlive] Invalid DB_KEEP_ALIVE_CRON "${schedule}" — falling back to default.`);
    schedule = DEFAULT_SCHEDULE;
  }

  cron.schedule(schedule, () => {
    runDbKeepAlive();
  }, {
    timezone: 'Africa/Lagos',
  });
  console.log(`[KeepAlive] Daily database keep-alive scheduled (${schedule}, Africa/Lagos).`);

  // Touch the database once at boot too, so every restart also counts as activity.
  runDbKeepAlive();
};

module.exports = { initDbKeepAlive, runDbKeepAlive };
