/**
 * FEMS - Writes audit entries to the activity_logs table.
 * Exports logActivity.
 */

const { query } = require('./db');

async function logActivity({
  userId,
  action,
  entityType = null,
  entityId = null,
  details = null,
  ipAddress = null,
}) {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        userId || null,
        action,
        entityType,
        entityId,
        details ? JSON.stringify(details) : null,
        ipAddress,
      ]
    );
  } catch (err) {
    console.error('[ActivityLog]', err.message);
  }
}

module.exports = { logActivity };
