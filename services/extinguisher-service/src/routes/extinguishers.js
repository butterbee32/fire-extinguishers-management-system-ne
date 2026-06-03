/**
 * FEMS - Fire extinguisher CRUD and inventory API routes.
 */

const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { query } = require('../../../../shared/db');
const { createAuthMiddleware, requireRoles } = require('../../../../shared/middleware');
const { ROLES } = require('../../../../shared/roles');
const { validationError, notFound } = require('../../../../shared/errorHandler');
const { parsePagination, buildPaginatedResponse } = require('../../../../shared/pagination');
const { logActivity } = require('../../../../shared/activityLog');

const router = express.Router();
const auth = createAuthMiddleware();

const TYPES = ['WATER', 'CO2', 'FOAM', 'DRY_CHEMICAL'];
const SIZES = ['2.5_LB', '5_LB', '9_LB', '12_LB'];
const STATUSES = ['ACTIVE', 'EXPIRED', 'MAINTENANCE', 'DECOMMISSIONED'];

function mapRow(row) {
  return {
    id: row.id,
    serialNumber: row.serial_number,
    location: row.location,
    type: row.type,
    size: row.size,
    installationDate: row.installation_date,
    expiryDate: row.expiry_date,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const extinguisherValidators = [
  body('serialNumber').trim().notEmpty(),
  body('location').trim().notEmpty(),
  body('type').isIn(TYPES),
  body('size').isIn(SIZES),
  body('installationDate').isISO8601().toDate(),
  body('expiryDate').isISO8601().toDate(),
  body('status').optional().isIn(STATUSES),
];

/**
 * @openapi
 * /api/extinguishers:
 *   post:
 *     tags: [Extinguishers]
 *     summary: Register a new fire extinguisher
 *     description: Requires Admin or Inspector. Login on port 3001, Authorize here with accessToken.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [serialNumber, location, type, size, installationDate, expiryDate]
 *             properties:
 *               serialNumber: { type: string, example: FE-001 }
 *               location: { type: string, example: Building A - Floor 1 }
 *               type: { type: string, enum: [WATER, CO2, FOAM, DRY_CHEMICAL], example: CO2 }
 *               size: { type: string, enum: [2.5_LB, 5_LB, 9_LB, 12_LB], example: 5_LB }
 *               installationDate: { type: string, format: date, example: '2024-01-15' }
 *               expiryDate: { type: string, format: date, example: '2026-01-15' }
 *               status: { type: string, enum: [ACTIVE, EXPIRED, MAINTENANCE, DECOMMISSIONED], example: ACTIVE }
 *     responses:
 *       201:
 *         description: Created
 *       401:
 *         description: Not authorized
 *       403:
 *         description: Admin only
 */
router.post(
  '/',
  auth,
  requireRoles(ROLES.ADMIN),
  extinguisherValidators,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const {
      serialNumber,
      location,
      type,
      size,
      installationDate,
      expiryDate,
      status = 'ACTIVE',
    } = req.body;

    try {
      const result = await query(
        `INSERT INTO fire_extinguishers
         (serial_number, location, type, size, installation_date, expiry_date, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [serialNumber, location, type, size, installationDate, expiryDate, status]
      );
      const row = result.rows[0];
      await logActivity({
        userId: req.user.id,
        action: 'EXTINGUISHER_CREATED',
        entityType: 'extinguisher',
        entityId: row.id,
        details: { serialNumber },
        ipAddress: req.ip,
      });
      res.status(201).json(mapRow(row));
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Serial number already exists' });
      }
      throw err;
    }
  }
);

/**
 * @openapi
 * /api/extinguishers:
 *   get:
 *     tags: [Extinguishers]
 *     summary: List all fire extinguishers
 *     security:
 *       - bearerAuth: []
 */
router.get('/', auth, async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const count = await query('SELECT COUNT(*)::int AS count FROM fire_extinguishers');
  const total = count.rows[0].count;
  const result = await query(
    'SELECT * FROM fire_extinguishers ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  res.json(buildPaginatedResponse(result.rows.map(mapRow), total, page, limit));
});

/**
 * @openapi
 * /api/extinguishers/{id}:
 *   get:
 *     tags: [Extinguishers]
 *     summary: Get extinguisher by ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 */
router.get(
  '/:id',
  auth,
  [param('id').isUUID()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const result = await query('SELECT * FROM fire_extinguishers WHERE id = $1', [
      req.params.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Fire extinguisher not found' });
    }
    res.json(mapRow(result.rows[0]));
  }
);

/**
 * @openapi
 * /api/extinguishers/{id}:
 *   put:
 *     tags: [Extinguishers]
 *     summary: Update fire extinguisher
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               serialNumber: { type: string }
 *               location: { type: string }
 *               type: { type: string, enum: [WATER, CO2, FOAM, DRY_CHEMICAL] }
 *               size: { type: string, enum: [2.5_LB, 5_LB, 9_LB, 12_LB] }
 *               installationDate: { type: string, format: date }
 *               expiryDate: { type: string, format: date }
 *               status: { type: string, enum: [ACTIVE, EXPIRED, MAINTENANCE, DECOMMISSIONED] }
 */
router.put(
  '/:id',
  auth,
  requireRoles(ROLES.ADMIN),
  [
    param('id').isUUID(),
    body('serialNumber').optional().trim().notEmpty(),
    body('location').optional().trim().notEmpty(),
    body('type').optional().isIn(TYPES),
    body('size').optional().isIn(SIZES),
    body('installationDate').optional().isISO8601().toDate(),
    body('expiryDate').optional().isISO8601().toDate(),
    body('status').optional().isIn(STATUSES),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      serialNumber,
      location,
      type,
      size,
      installationDate,
      expiryDate,
      status,
    } = req.body;

    try {
      const result = await query(
        `UPDATE fire_extinguishers SET
           serial_number = COALESCE($1, serial_number),
           location = COALESCE($2, location),
           type = COALESCE($3, type),
           size = COALESCE($4, size),
           installation_date = COALESCE($5, installation_date),
           expiry_date = COALESCE($6, expiry_date),
           status = COALESCE($7, status),
           updated_at = NOW()
         WHERE id = $8
         RETURNING *`,
        [
          serialNumber || null,
          location || null,
          type || null,
          size || null,
          installationDate || null,
          expiryDate || null,
          status || null,
          req.params.id,
        ]
      );
      if (result.rows.length === 0) return notFound(res, 'Fire extinguisher not found');
      await logActivity({
        userId: req.user.id,
        action: 'EXTINGUISHER_UPDATED',
        entityType: 'extinguisher',
        entityId: req.params.id,
        ipAddress: req.ip,
      });
      res.json(mapRow(result.rows[0]));
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ error: 'Serial number already exists' });
      }
      throw err;
    }
  }
);

/**
 * @openapi
 * /api/extinguishers/{id}:
 *   delete:
 *     tags: [Extinguishers]
 *     summary: Delete fire extinguisher
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 */
router.delete(
  '/:id',
  auth,
  requireRoles(ROLES.ADMIN),
  [param('id').isUUID()],
  async (req, res) => {
    const result = await query(
      'DELETE FROM fire_extinguishers WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (result.rows.length === 0) return notFound(res, 'Fire extinguisher not found');
    await logActivity({
      userId: req.user.id,
      action: 'EXTINGUISHER_DELETED',
      entityType: 'extinguisher',
      entityId: req.params.id,
      ipAddress: req.ip,
    });
    res.json({ message: 'Fire extinguisher deleted', id: result.rows[0].id });
  }
);

module.exports = router;
