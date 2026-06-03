/**
 * FEMS - Admin activity log listing routes.
 * Mounted at /api/activity-logs.
 */

const express = require('express');
const { query } = require('../../../../shared/db');
const { createAuthMiddleware, requireRoles } = require('../../../../shared/middleware');
const { ROLES } = require('../../../../shared/roles');
const { parsePagination, buildPaginatedResponse } = require('../../../../shared/pagination');

const router = express.Router();
const auth = createAuthMiddleware();

router.get('/', auth, requireRoles(ROLES.ADMIN), async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, { defaultLimit: 20 });

  const count = await query('SELECT COUNT(*)::int AS count FROM activity_logs');
  const total = count.rows[0].count;

  const result = await query(
    `SELECT al.*, u.email, u.first_name, u.last_name
     FROM activity_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ORDER BY al.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  const data = result.rows.map((r) => ({
    id: r.id,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    details: r.details,
    ipAddress: r.ip_address,
    createdAt: r.created_at,
    user: r.email
      ? { email: r.email, firstName: r.first_name, lastName: r.last_name }
      : null,
  }));

  res.json(buildPaginatedResponse(data, total, page, limit));
});

module.exports = router;
