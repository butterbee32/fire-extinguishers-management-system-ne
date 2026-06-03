async function sendNotification({ userIds, type, title, message, relatedEntityType, relatedEntityId }) {
  const baseUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
  const payload = {
    userIds,
    type,
    title,
    message,
    relatedEntityType,
    relatedEntityId,
  };

  try {
    const res = await fetch(`${baseUrl}/api/notifications/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.warn('Notification service returned', res.status);
    }
  } catch (err) {
    console.warn('Failed to reach notification service:', err.message);
  }
}

async function notifyInspectorsAndAdmins({ type, title, message, relatedEntityType, relatedEntityId }) {
  const { query } = require('../../../../shared/db');
  const result = await query(
    `SELECT id FROM users WHERE role IN ('INSPECTOR', 'ADMIN')`
  );
  const userIds = result.rows.map((r) => r.id);
  if (userIds.length === 0) return;
  await sendNotification({
    userIds,
    type,
    title,
    message,
    relatedEntityType,
    relatedEntityId,
  });
}

module.exports = { sendNotification, notifyInspectorsAndAdmins };
