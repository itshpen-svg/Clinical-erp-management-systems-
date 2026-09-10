const db = require('../config/db');

/**
 * Fire-and-forget audit log write. Never blocks or fails the main request -
 * a missed audit row should not stop a doctor from saving a patient record,
 * but we do log the failure loudly so it gets noticed.
 */
async function logAction(userId, action, entity, entityId) {
  try {
    await db.query(
      'INSERT INTO audit_logs (user_id, action, entity, entity_id) VALUES ($1, $2, $3, $4)',
      [userId, action, entity, entityId]
    );
  } catch (err) {
    console.error('⚠️  Failed to write audit log:', err.message);
  }
}

module.exports = { logAction };
