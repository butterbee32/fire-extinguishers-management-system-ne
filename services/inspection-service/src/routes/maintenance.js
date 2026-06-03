/**
 * FEMS - Extinguisher maintenance record API routes.
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../../../../shared/db');
const { createAuthMiddleware, requireRoles } = require('../../../../shared/middleware');
const { ROLES } = require('../../../../shared/roles');
const { validationError, notFound } = require('../../../../shared/errorHandler');
const { parsePagination, buildPaginatedResponse } = require('../../../../shared/pagination');
const { logActivity } = require('../../../../shared/activityLog');

const router = express.Router();
const auth = createAuthMiddleware();

function mapMaintenance(row) {
  return {
    id: row.id,
    extinguisherId: row.extinguisher_id,
    inspectorId: row.inspector_id,
    actionTaken: row.action_taken,
    maintenanceDate: row.maintenance_date,
    issuesIdentified: row.issues_identified,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

router.post(
  '/',
  auth,
  requireRoles(ROLES.ADMIN, ROLES.INSPECTOR),
  [
    body('extinguisherId').isUUID(),
    body('actionTaken').trim().notEmpty(),
    body('maintenanceDate').isISO8601().toDate(),
    body('issuesIdentified').optional().trim(),
    body('notes').optional().trim(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { extinguisherId, actionTaken, maintenanceDate, issuesIdentified, notes } =
      req.body;

    const ext = await query('SELECT id FROM fire_extinguishers WHERE id = $1', [
      extinguisherId,
    ]);
    if (ext.rows.length === 0) return notFound(res, 'Fire extinguisher not found');

    const result = await query(
      `INSERT INTO maintenance_logs
       (extinguisher_id, inspector_id, action_taken, maintenance_date, issues_identified, notes)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        extinguisherId,
        req.user.id,
        actionTaken,
        maintenanceDate,
        issuesIdentified || null,
        notes || null,
      ]
    );

    await query(
      `UPDATE fire_extinguishers SET status = 'MAINTENANCE', updated_at = NOW() WHERE id = $1`,
      [extinguisherId]
    );

    await logActivity({
      userId: req.user.id,
      action: 'MAINTENANCE_LOGGED',
      entityType: 'maintenance',
      entityId: result.rows[0].id,
      details: { extinguisherId, actionTaken },
      ipAddress: req.ip,
    });

    res.status(201).json(mapMaintenance(result.rows[0]));
  }
);

router.get('/', auth, async (req, res) => {
  const { extinguisherId } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  let where = 'WHERE 1=1';
  const params = [];
  let i = 1;

  if (extinguisherId) {
    where += ` AND extinguisher_id = $${i++}`;
    params.push(extinguisherId);
  }

  if (req.user.role === ROLES.INSPECTOR) {
    where += ` AND inspector_id = $${i++}`;
    params.push(req.user.id);
  }

  const countResult = await query(
    `SELECT COUNT(*)::int AS count FROM maintenance_logs ${where}`,
    params
  );
  const total = countResult.rows[0].count;

  const result = await query(
    `SELECT * FROM maintenance_logs ${where}
     ORDER BY maintenance_date DESC LIMIT $${i++} OFFSET $${i}`,
    [...params, limit, offset]
  );

  res.json(buildPaginatedResponse(result.rows.map(mapMaintenance), total, page, limit));
});

module.exports = router;
