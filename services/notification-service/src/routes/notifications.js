/**
 * FEMS - User notification list, read state, and bulk-create routes.
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { query } = require('../../../../shared/db');
const { createAuthMiddleware } = require('../../../../shared/middleware');

const router = express.Router();
const auth = createAuthMiddleware();

function mapNotification(row) {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    message: row.message,
    read: row.read,
    relatedEntityType: row.related_entity_type,
    relatedEntityId: row.related_entity_id,
    createdAt: row.created_at,
  };
}

/**
 * @openapi
 * /api/notifications/bulk:
 *   post:
 *     tags: [Notifications]
 *     summary: Create notifications for multiple users (internal)
 *     security: []
 */
router.post(
  '/bulk',
  [
    body('userIds').isArray({ min: 1 }),
    body('userIds.*').isUUID(),
    body('type').notEmpty(),
    body('title').notEmpty(),
    body('message').notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userIds, type, title, message, relatedEntityType, relatedEntityId } =
      req.body;

    const created = [];
    for (const userId of userIds) {
      const result = await query(
        `INSERT INTO notifications
         (user_id, type, title, message, related_entity_type, related_entity_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [userId, type, title, message, relatedEntityType || null, relatedEntityId || null]
      );
      created.push(mapNotification(result.rows[0]));
    }

    res.status(201).json({ count: created.length, notifications: created });
  }
);

/**
 * @openapi
 * /api/notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: List notifications for current user
 */
router.get('/', auth, async (req, res) => {
  const unreadOnly = req.query.unread === 'true';
  let sql =
    'SELECT * FROM notifications WHERE user_id = $1';
  const params = [req.user.id];
  if (unreadOnly) {
    sql += ' AND read = FALSE';
  }
  sql += ' ORDER BY created_at DESC';
  const result = await query(sql, params);
  res.json(result.rows.map(mapNotification));
});

/**
 * @openapi
 * /api/notifications/{id}/read:
 *   patch:
 *     tags: [Notifications]
 *     summary: Mark notification as read
 */
router.patch(
  '/:id/read',
  auth,
  [param('id').isUUID()],
  async (req, res) => {
    const result = await query(
      `UPDATE notifications SET read = TRUE
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.json(mapNotification(result.rows[0]));
  }
);

module.exports = router;
