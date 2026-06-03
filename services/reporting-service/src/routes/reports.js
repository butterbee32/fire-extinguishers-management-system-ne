/**
 * FEMS - Dashboard summaries and CSV/PDF report export routes.
 */

const express = require('express');
const { query } = require('../../../../shared/db');
const { createAuthMiddleware, requireRoles } = require('../../../../shared/middleware');
const { ROLES } = require('../../../../shared/roles');
const { rowsToCsv, streamToPdf } = require('../lib/export');

const router = express.Router();
const auth = createAuthMiddleware();

async function inventorySummary(period) {
  const total = await query('SELECT COUNT(*)::int AS count FROM fire_extinguishers');
  let periodSql = '';
  if (period === 'daily') {
    periodSql = `AND created_at >= CURRENT_DATE`;
  } else if (period === 'monthly') {
    periodSql = `AND created_at >= date_trunc('month', CURRENT_DATE)`;
  } else if (period === 'yearly') {
    periodSql = `AND created_at >= date_trunc('year', CURRENT_DATE)`;
  }
  const added = await query(
    `SELECT COUNT(*)::int AS count FROM fire_extinguishers WHERE 1=1 ${periodSql}`
  );
  const byStatus = await query(
    `SELECT status, COUNT(*)::int AS count FROM fire_extinguishers GROUP BY status`
  );
  const byType = await query(
    `SELECT type, COUNT(*)::int AS count FROM fire_extinguishers GROUP BY type`
  );
  return {
    total: total.rows[0].count,
    addedInPeriod: added.rows[0].count,
    period: period || 'all',
    byStatus: byStatus.rows,
    byType: byType.rows,
  };
}

async function markOverdueInspections() {
  await query(
    `UPDATE inspections SET status = 'OVERDUE', updated_at = NOW()
     WHERE status IN ('REQUESTED', 'ASSIGNED', 'IN_PROGRESS')
       AND (scheduled_date < CURRENT_DATE
            OR (scheduled_date = CURRENT_DATE AND scheduled_time < CURRENT_TIME))`
  );
}

/**
 * @openapi
 * /api/reports/inventory:
 *   get:
 *     tags: [Reports]
 *     summary: Inventory report (total, daily, monthly, yearly)
 */
router.get('/inventory', auth, requireRoles(ROLES.ADMIN, ROLES.INSPECTOR), async (req, res) => {
  const period = req.query.period;
  const data = await inventorySummary(period);
  res.json(data);
});

/**
 * @openapi
 * /api/reports/inspections:
 *   get:
 *     tags: [Reports]
 *     summary: Inspection report (pending, completed, overdue)
 */
router.get('/inspections', auth, requireRoles(ROLES.ADMIN, ROLES.INSPECTOR), async (_req, res) => {
  await markOverdueInspections();
  const pending = await query(
    `SELECT COUNT(*)::int AS count FROM inspections WHERE status IN ('REQUESTED', 'ASSIGNED', 'IN_PROGRESS')`
  );
  const completed = await query(
    `SELECT COUNT(*)::int AS count FROM inspections WHERE status = 'COMPLETED'`
  );
  const overdue = await query(
    `SELECT COUNT(*)::int AS count FROM inspections WHERE status = 'OVERDUE'`
  );
  const recent = await query(
    `SELECT i.*, f.serial_number, f.location
     FROM inspections i
     JOIN fire_extinguishers f ON f.id = i.extinguisher_id
     ORDER BY i.scheduled_date DESC LIMIT 20`
  );
  res.json({
    pending: pending.rows[0].count,
    completed: completed.rows[0].count,
    overdue: overdue.rows[0].count,
    recent: recent.rows,
  });
});

/**
 * @openapi
 * /api/reports/compliance:
 *   get:
 *     tags: [Reports]
 *     summary: Compliance report (expired, upcoming expirations)
 */
router.get('/compliance', auth, requireRoles(ROLES.ADMIN, ROLES.INSPECTOR), async (_req, res) => {
  const expired = await query(
    `SELECT * FROM fire_extinguishers WHERE expiry_date < CURRENT_DATE OR status = 'EXPIRED'`
  );
  const upcoming = await query(
    `SELECT * FROM fire_extinguishers
     WHERE expiry_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '90 days'
     AND status != 'DECOMMISSIONED'`
  );
  const active = await query(
    `SELECT COUNT(*)::int AS count FROM fire_extinguishers WHERE status = 'ACTIVE'`
  );
  res.json({
    complianceStatus: {
      activeUnits: active.rows[0].count,
      expiredCount: expired.rows.length,
      upcomingExpirationsCount: upcoming.rows.length,
    },
    expired: expired.rows,
    upcomingExpirations: upcoming.rows,
  });
});

/**
 * @openapi
 * /api/reports/maintenance:
 *   get:
 *     tags: [Reports]
 *     summary: Maintenance report (history, frequency, recent)
 */
router.get('/maintenance', auth, requireRoles(ROLES.ADMIN, ROLES.INSPECTOR), async (_req, res) => {
  const history = await query(
    `SELECT m.*, f.serial_number, u.first_name, u.last_name
     FROM maintenance_logs m
     JOIN fire_extinguishers f ON f.id = m.extinguisher_id
     JOIN users u ON u.id = m.inspector_id
     ORDER BY m.maintenance_date DESC`
  );
  const frequency = await query(
    `SELECT extinguisher_id, COUNT(*)::int AS maintenance_count
     FROM maintenance_logs GROUP BY extinguisher_id ORDER BY maintenance_count DESC`
  );
  const recent = await query(
    `SELECT * FROM maintenance_logs ORDER BY maintenance_date DESC LIMIT 10`
  );
  res.json({
    totalLogs: history.rows.length,
    frequency: frequency.rows,
    recentActivities: recent.rows,
    history: history.rows,
  });
});

/**
 * @openapi
 * /api/reports/dashboard:
 *   get:
 *     tags: [Reports]
 *     summary: Real-time dashboard summary
 */
/** Limited report for USER role */
router.get('/my-summary', auth, requireRoles(ROLES.USER), async (req, res) => {
  await markOverdueInspections();
  const myInspections = await query(
    `SELECT status, COUNT(*)::int AS count FROM inspections
     WHERE requested_by = $1 GROUP BY status`,
    [req.user.id]
  );
  const extinguishers = await query('SELECT COUNT(*)::int AS count FROM fire_extinguishers');
  res.json({
    totalExtinguishers: extinguishers.rows[0].count,
    myInspections: myInspections.rows,
    generatedAt: new Date().toISOString(),
  });
});

router.get('/dashboard', auth, async (_req, res) => {
  await markOverdueInspections();
  const inventory = await inventorySummary();
  const inspections = await query(
    `SELECT status, COUNT(*)::int AS count FROM inspections GROUP BY status`
  );
  const compliance = await query(
    `SELECT COUNT(*)::int AS expired FROM fire_extinguishers WHERE expiry_date < CURRENT_DATE`
  );
  const maintenance = await query(`SELECT COUNT(*)::int AS count FROM maintenance_logs`);
  res.json({
    inventory,
    inspections: inspections.rows,
    expiredExtinguishers: compliance.rows[0].expired,
    maintenanceLogs: maintenance.rows[0].count,
    generatedAt: new Date().toISOString(),
  });
});

/**
 * @openapi
 * /api/reports/export/{reportType}:
 *   get:
 *     tags: [Reports]
 *     summary: Export report as PDF or CSV
 */
router.get(
  '/export/:reportType',
  auth,
  requireRoles(ROLES.ADMIN, ROLES.INSPECTOR),
  async (req, res) => {
    const { reportType } = req.params;
    const format = (req.query.format || 'csv').toLowerCase();
    const period = req.query.period;

    let title;
    let headers;
    let rows = [];
    let summaryLines = [];

    if (reportType === 'inventory') {
      const data = await inventorySummary(period);
      title = `Inventory Report (${data.period})`;
      summaryLines = [
        `Total extinguishers: ${data.total}`,
        `Added in period: ${data.addedInPeriod}`,
      ];
      headers = ['status', 'count'];
      rows = data.byStatus.map((r) => ({ status: r.status, count: r.count }));
    } else if (reportType === 'inspections') {
      await markOverdueInspections();
      title = 'Inspection Report';
      const result = await query(
        `SELECT i.id, i.status, i.scheduled_date, i.scheduled_time, f.serial_number
         FROM inspections i
         JOIN fire_extinguishers f ON f.id = i.extinguisher_id
         ORDER BY i.scheduled_date DESC`
      );
      headers = ['serial_number', 'status', 'scheduled_date', 'scheduled_time'];
      rows = result.rows.map((r) => ({
        serial_number: r.serial_number,
        status: r.status,
        scheduled_date: r.scheduled_date,
        scheduled_time: r.scheduled_time,
      }));
    } else if (reportType === 'compliance') {
      title = 'Compliance Report';
      const result = await query(
        `SELECT serial_number, location, expiry_date, status FROM fire_extinguishers
         WHERE expiry_date <= CURRENT_DATE + INTERVAL '90 days'
         ORDER BY expiry_date`
      );
      headers = ['serial_number', 'location', 'expiry_date', 'status'];
      rows = result.rows;
    } else if (reportType === 'maintenance') {
      title = 'Maintenance Report';
      const result = await query(
        `SELECT f.serial_number, m.action_taken, m.maintenance_date, m.issues_identified
         FROM maintenance_logs m
         JOIN fire_extinguishers f ON f.id = m.extinguisher_id
         ORDER BY m.maintenance_date DESC`
      );
      headers = ['serial_number', 'action_taken', 'maintenance_date', 'issues_identified'];
      rows = result.rows;
    } else {
      return res.status(400).json({
        error: 'Invalid reportType. Use inventory, inspections, compliance, or maintenance',
      });
    }

    if (format === 'csv') {
      const csv = rowsToCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${reportType}-report.csv"`
      );
      return res.send(csv);
    }

    if (format === 'pdf') {
      const pdf = await streamToPdf({
        title,
        sections: [
          { heading: 'Summary', lines: summaryLines },
          {
            heading: 'Details',
            table: { headers, rows },
          },
        ],
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${reportType}-report.pdf"`
      );
      return res.send(pdf);
    }

    res.status(400).json({ error: 'format must be csv or pdf' });
  }
);

module.exports = router;
