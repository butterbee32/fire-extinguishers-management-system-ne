/**
 * FEMS - Inspection scheduling, assignment, and completion routes.
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { query } = require('../../../../shared/db');
const { createAuthMiddleware, requireRoles } = require('../../../../shared/middleware');
const { ROLES } = require('../../../../shared/roles');
const { validationError, notFound, forbidden } = require('../../../../shared/errorHandler');
const { parsePagination, buildPaginatedResponse } = require('../../../../shared/pagination');
const { logActivity } = require('../../../../shared/activityLog');
const { sendNotification } = require('../lib/notify');

const router = express.Router();
const auth = createAuthMiddleware();

function mapInspection(row) {
  return {
    id: row.id,
    extinguisherId: row.extinguisher_id,
    scheduledDate: row.scheduled_date,
    scheduledTime: row.scheduled_time,
    status: row.status,
    inspectorId: row.inspector_id,
    requestedBy: row.requested_by,
    notes: row.notes,
    issueReport: row.issue_report,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** USER requests inspection; ADMIN can create with assignment */
router.post(
  '/',
  auth,
  requireRoles(ROLES.ADMIN, ROLES.USER),
  [
    body('extinguisherId').isUUID(),
    body('scheduledDate').isISO8601().toDate(),
    body('scheduledTime').matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/),
    body('notes').optional().trim(),
    body('issueReport').optional().trim(),
    body('inspectorId').optional().isUUID(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { extinguisherId, scheduledDate, scheduledTime, notes, issueReport, inspectorId } =
      req.body;

    const ext = await query('SELECT id, serial_number, location FROM fire_extinguishers WHERE id = $1', [
      extinguisherId,
    ]);
    if (ext.rows.length === 0) return notFound(res, 'Fire extinguisher not found');

    let status = 'REQUESTED';
    let assignedInspector = null;

    if (req.user.role === ROLES.ADMIN) {
      if (inspectorId) {
        const insp = await query(
          `SELECT id FROM users WHERE id = $1 AND role = 'INSPECTOR' AND account_status = 'ACTIVE'`,
          [inspectorId]
        );
        if (insp.rows.length === 0) {
          return res.status(400).json({ error: 'Invalid inspector' });
        }
        status = 'ASSIGNED';
        assignedInspector = inspectorId;
      }
    } else if (inspectorId) {
      return forbidden(res, 'Only admin can assign inspectors');
    }

    const result = await query(
      `INSERT INTO inspections
       (extinguisher_id, scheduled_date, scheduled_time, status, inspector_id, requested_by, notes, issue_report)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        extinguisherId,
        scheduledDate,
        scheduledTime,
        status,
        assignedInspector,
        req.user.id,
        notes || null,
        issueReport || null,
      ]
    );

    const inspection = result.rows[0];
    const extRow = ext.rows[0];

    await logActivity({
      userId: req.user.id,
      action: status === 'ASSIGNED' ? 'INSPECTION_ASSIGNED' : 'INSPECTION_REQUESTED',
      entityType: 'inspection',
      entityId: inspection.id,
      details: { serialNumber: extRow.serial_number },
      ipAddress: req.ip,
    });

    if (assignedInspector) {
      await sendNotification({
        userIds: [assignedInspector],
        type: 'INSPECTION_ASSIGNED',
        title: 'Inspection assigned to you',
        message: `Inspect ${extRow.serial_number} at ${extRow.location} on ${scheduledDate}.`,
        relatedEntityType: 'inspection',
        relatedEntityId: inspection.id,
      });
    }

    res.status(201).json(mapInspection(inspection));
  }
);

/** ADMIN assigns inspector to REQUESTED inspection */
router.patch(
  '/:id/assign',
  auth,
  requireRoles(ROLES.ADMIN),
  [param('id').isUUID(), body('inspectorId').isUUID()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const insp = await query(
      `SELECT id FROM users WHERE id = $1 AND role = 'INSPECTOR' AND account_status = 'ACTIVE'`,
      [req.body.inspectorId]
    );
    if (insp.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid inspector' });
    }

    const result = await query(
      `UPDATE inspections SET
         inspector_id = $1,
         status = 'ASSIGNED',
         updated_at = NOW()
       WHERE id = $2 AND status IN ('REQUESTED', 'ASSIGNED')
       RETURNING *`,
      [req.body.inspectorId, req.params.id]
    );

    if (result.rows.length === 0) {
      return notFound(res, 'Inspection not found or cannot be assigned');
    }

    const row = result.rows[0];
    await sendNotification({
      userIds: [req.body.inspectorId],
      type: 'INSPECTION_ASSIGNED',
      title: 'New inspection assignment',
      message: `You have been assigned inspection ${row.id}.`,
      relatedEntityType: 'inspection',
      relatedEntityId: row.id,
    });

    await logActivity({
      userId: req.user.id,
      action: 'INSPECTION_ASSIGNED',
      entityType: 'inspection',
      entityId: row.id,
      details: { inspectorId: req.body.inspectorId },
      ipAddress: req.ip,
    });

    res.json(mapInspection(row));
  }
);

router.get('/', auth, async (req, res) => {
  const { status, extinguisherId } = req.query;
  const { page, limit, offset } = parsePagination(req.query);

  let where = 'WHERE 1=1';
  const params = [];
  let i = 1;

  if (status) {
    where += ` AND status = $${i++}`;
    params.push(status);
  }
  if (extinguisherId) {
    where += ` AND extinguisher_id = $${i++}`;
    params.push(extinguisherId);
  }

  if (req.user.role === ROLES.USER) {
    where += ` AND requested_by = $${i++}`;
    params.push(req.user.id);
  } else if (req.user.role === ROLES.INSPECTOR) {
    where += ` AND inspector_id = $${i++}`;
    params.push(req.user.id);
  }

  const countResult = await query(
    `SELECT COUNT(*)::int AS count FROM inspections ${where}`,
    params
  );
  const total = countResult.rows[0].count;

  const result = await query(
    `SELECT * FROM inspections ${where}
     ORDER BY scheduled_date DESC, scheduled_time DESC
     LIMIT $${i++} OFFSET $${i}`,
    [...params, limit, offset]
  );

  const data = result.rows.map(mapInspection);
  res.json(buildPaginatedResponse(data, total, page, limit));
});

router.patch(
  '/:id/start',
  auth,
  requireRoles(ROLES.INSPECTOR, ROLES.ADMIN),
  [param('id').isUUID()],
  async (req, res) => {
    const result = await query(
      `UPDATE inspections SET status = 'IN_PROGRESS', updated_at = NOW()
       WHERE id = $1 AND inspector_id = $2 AND status = 'ASSIGNED'
       RETURNING *`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0) {
      return forbidden(res, 'Not assigned to you or invalid status');
    }
    res.json(mapInspection(result.rows[0]));
  }
);

router.patch(
  '/:id/complete',
  auth,
  requireRoles(ROLES.INSPECTOR, ROLES.ADMIN),
  [
    param('id').isUUID(),
    body('notes').optional().trim(),
    body('extinguisherStatus').optional().isIn(['ACTIVE', 'MAINTENANCE', 'EXPIRED', 'DECOMMISSIONED']),
  ],
  async (req, res) => {
    const isAdmin = req.user.role === ROLES.ADMIN;
    const result = await query(
      `UPDATE inspections SET
         status = 'COMPLETED',
         notes = COALESCE($1, notes),
         completed_at = NOW(),
         updated_at = NOW()
       WHERE id = $2
         AND (${isAdmin ? 'true' : 'inspector_id = $3'})
         AND status IN ('ASSIGNED', 'IN_PROGRESS', 'OVERDUE')
       RETURNING *`,
      isAdmin
        ? [req.body.notes || null, req.params.id]
        : [req.body.notes || null, req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return notFound(res, 'Inspection not found or not authorized');
    }

    const row = result.rows[0];

    if (req.body.extinguisherStatus) {
      await query(
        `UPDATE fire_extinguishers SET status = $1, updated_at = NOW() WHERE id = $2`,
        [req.body.extinguisherStatus, row.extinguisher_id]
      );
    }

    await logActivity({
      userId: req.user.id,
      action: 'INSPECTION_COMPLETED',
      entityType: 'inspection',
      entityId: row.id,
      ipAddress: req.ip,
    });

    res.json(mapInspection(row));
  }
);

router.get('/:id', auth, [param('id').isUUID()], async (req, res) => {
  const result = await query('SELECT * FROM inspections WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) return notFound(res, 'Inspection not found');

  const row = result.rows[0];
  if (
    req.user.role === ROLES.USER &&
    row.requested_by !== req.user.id
  ) {
    return forbidden(res);
  }
  if (
    req.user.role === ROLES.INSPECTOR &&
    row.inspector_id !== req.user.id
  ) {
    return forbidden(res);
  }

  res.json(mapInspection(row));
});

module.exports = router;
