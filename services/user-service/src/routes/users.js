/**
 * FEMS - User registration, profile, OTP, and admin user management routes.
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../../../../shared/db');
const {
  hashPassword,
  comparePassword,
  generateResetToken,
  hashToken,
} = require('../../../../shared/auth');
const { createAuthMiddleware, requireRoles } = require('../../../../shared/middleware');
const { ROLES } = require('../../../../shared/roles');
const { validationError, notFound, conflict } = require('../../../../shared/errorHandler');
const { parsePagination, buildPaginatedResponse } = require('../../../../shared/pagination');
const { logActivity } = require('../../../../shared/activityLog');
const { generateOtp, hashOtp, verifyOtp } = require('../../../../shared/otp');
const { sendOtpEmail } = require('../../../../shared/email');

const router = express.Router();
const auth = createAuthMiddleware();

async function createAndSendOtp(userId, email, purpose) {
  const otp = generateOtp();
  const otpHash = await hashOtp(otp);
  const expires = new Date();
  expires.setMinutes(expires.getMinutes() + 15);

  await query(
    `UPDATE email_verification_otps SET used_at = NOW()
     WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL`,
    [userId, purpose]
  );

  await query(
    `INSERT INTO email_verification_otps (user_id, otp_hash, purpose, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, otpHash, purpose, expires]
  );

  await sendOtpEmail(email, otp, purpose === 'password_reset' ? 'password_reset' : 'verification');
  return otp;
}

/** Public registration — USER role only, pending OTP */
router.post(
  '/register',
  [
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must include upper, lower, and a number'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { firstName, lastName, email, password } = req.body;

    try {
      const existing = await query('SELECT id, account_status FROM users WHERE email = $1', [
        email,
      ]);
      if (existing.rows.length > 0) {
        const row = existing.rows[0];
        if (row.account_status === 'PENDING_VERIFICATION') {
          const otp = await createAndSendOtp(row.id, email, 'registration');
          if (process.env.NODE_ENV !== 'production') {
            console.log(`[Register] OTP for ${email}: ${otp}`);
          }
          return res.status(200).json({
            message:
              'Account already exists but is not verified. A new OTP was sent — check your email.',
            userId: row.id,
            email,
            accountStatus: 'PENDING_VERIFICATION',
          });
        }
        return conflict(res, 'Email already registered. Please sign in.');
      }

      const passwordHash = await hashPassword(password);
      const result = await query(
        `INSERT INTO users (first_name, last_name, email, password_hash, role, account_status)
         VALUES ($1, $2, $3, $4, 'USER', 'PENDING_VERIFICATION')
         RETURNING id, email`,
        [firstName, lastName, email, passwordHash]
      );

      const user = result.rows[0];
      let otp;
      try {
        otp = await createAndSendOtp(user.id, user.email, 'registration');
      } catch (otpErr) {
        await query('DELETE FROM users WHERE id = $1', [user.id]);
        console.error('[Register] OTP step failed:', otpErr);
        return res.status(500).json({
          error:
            'Could not send verification code. Run npm run db:migrate and restart services.',
          details: otpErr.message,
        });
      }

      await logActivity({
        userId: user.id,
        action: 'USER_REGISTERED',
        entityType: 'user',
        entityId: user.id,
        details: { email },
        ipAddress: req.ip,
      });

      console.log(`[Register] OTP for ${email}: ${otp}`);

      res.status(201).json({
        message:
          'Registration successful. Enter the 6-digit code sent to your email.',
        userId: user.id,
        email: user.email,
        accountStatus: 'PENDING_VERIFICATION',
      });
    } catch (err) {
      console.error('[Register]', err);
      if (err.code === '42703' || err.code === '42P01') {
        return res.status(500).json({
          error: 'Database schema is out of date. Run: npm run db:migrate',
        });
      }
      return res.status(500).json({
        error: err.message || 'Registration failed',
      });
    }
  }
);

router.post(
  '/verify-otp',
  [body('email').isEmail().normalizeEmail(), body('otp').isLength({ min: 6, max: 6 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { email, otp } = req.body;
    const userResult = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid OTP or email' });
    }

    const userId = userResult.rows[0].id;
    const otpRow = await query(
      `SELECT id, otp_hash FROM email_verification_otps
       WHERE user_id = $1 AND purpose = 'registration' AND used_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );

    if (otpRow.rows.length === 0) {
      return res.status(400).json({ error: 'OTP expired or not found. Request a new code.' });
    }

    const valid = await verifyOtp(otp, otpRow.rows[0].otp_hash);
    if (!valid) return res.status(400).json({ error: 'Invalid OTP' });

    await query('UPDATE email_verification_otps SET used_at = NOW() WHERE id = $1', [
      otpRow.rows[0].id,
    ]);
    await query(
      `UPDATE users SET account_status = 'ACTIVE', updated_at = NOW() WHERE id = $1`,
      [userId]
    );

    await logActivity({
      userId,
      action: 'EMAIL_VERIFIED',
      entityType: 'user',
      entityId: userId,
      ipAddress: req.ip,
    });

    res.json({ message: 'Email verified. You can now log in.' });
  }
);

router.post(
  '/resend-otp',
  [body('email').isEmail().normalizeEmail()],
  async (req, res) => {
    const { email } = req.body;
    const userResult = await query(
      `SELECT id, account_status FROM users WHERE email = $1`,
      [email]
    );
    if (userResult.rows.length === 0) {
      return res.json({ message: 'If the account exists, a new OTP has been sent.' });
    }
    const user = userResult.rows[0];
    if (user.account_status !== 'PENDING_VERIFICATION') {
      return res.json({ message: 'Account is already verified.' });
    }
    const otp = await createAndSendOtp(user.id, email, 'registration');
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ResendOtp] OTP for ${email}: ${otp}`);
    }
    res.json({ message: 'A new OTP has been sent.' });
  }
);

/** Admin registers an inspector (active immediately) */
router.post(
  '/inspectors',
  auth,
  requireRoles(ROLES.ADMIN),
  [
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { firstName, lastName, email, password } = req.body;
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) return conflict(res, 'Email already registered');

    const passwordHash = await hashPassword(password);
    const result = await query(
      `INSERT INTO users (first_name, last_name, email, password_hash, role, account_status)
       VALUES ($1, $2, $3, $4, 'INSPECTOR', 'ACTIVE')
       RETURNING id, first_name, last_name, email, role, account_status, created_at`,
      [firstName, lastName, email, passwordHash]
    );

    const u = result.rows[0];
    await logActivity({
      userId: req.user.id,
      action: 'INSPECTOR_REGISTERED',
      entityType: 'user',
      entityId: u.id,
      details: { email },
      ipAddress: req.ip,
    });

    res.status(201).json({
      id: u.id,
      firstName: u.first_name,
      lastName: u.last_name,
      email: u.email,
      role: u.role,
      accountStatus: u.account_status,
      createdAt: u.created_at,
      // Shown once to admin — only bcrypt hash is stored in the database
      initialPassword: password,
    });
  }
);

router.get('/profile', auth, async (req, res) => {
  const result = await query(
    `SELECT id, first_name, last_name, email, role, account_status, created_at, updated_at
     FROM users WHERE id = $1`,
    [req.user.id]
  );
  if (result.rows.length === 0) return notFound(res, 'User not found');
  const u = result.rows[0];
  res.json({
    id: u.id,
    firstName: u.first_name,
    lastName: u.last_name,
    email: u.email,
    role: u.role,
    accountStatus: u.account_status,
    createdAt: u.created_at,
    updatedAt: u.updated_at,
  });
});

router.put(
  '/profile',
  auth,
  [
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('email').optional().isEmail().normalizeEmail(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { firstName, lastName, email } = req.body;
    if (email) {
      const dup = await query('SELECT id FROM users WHERE email = $1 AND id != $2', [
        email,
        req.user.id,
      ]);
      if (dup.rows.length > 0) return conflict(res, 'Email already in use');
    }

    const result = await query(
      `UPDATE users SET
         first_name = COALESCE($1, first_name),
         last_name = COALESCE($2, last_name),
         email = COALESCE($3, email),
         updated_at = NOW()
       WHERE id = $4
       RETURNING id, first_name, last_name, email, role, updated_at`,
      [firstName || null, lastName || null, email || null, req.user.id]
    );

    const u = result.rows[0];
    res.json({
      id: u.id,
      firstName: u.first_name,
      lastName: u.last_name,
      email: u.email,
      role: u.role,
      updatedAt: u.updated_at,
    });
  }
);

router.post(
  '/change-password',
  auth,
  [body('currentPassword').notEmpty(), body('newPassword').isLength({ min: 8 })],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { currentPassword, newPassword } = req.body;
    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await comparePassword(currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

    const newHash = await hashPassword(newPassword);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      req.user.id,
    ]);
    res.json({ message: 'Password updated successfully' });
  }
);

router.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { email } = req.body;
    try {
      const result = await query('SELECT id FROM users WHERE email = $1', [email]);
      if (result.rows.length > 0) {
        const otp = await createAndSendOtp(result.rows[0].id, email, 'password_reset');
        if (process.env.NODE_ENV !== 'production') {
          console.log(`[ForgotPassword] OTP for ${email}: ${otp}`);
        }
      }
      res.json({
        message:
          'If the email exists, an OTP was sent. Check your inbox (or the user-service terminal in development).',
      });
    } catch (err) {
      console.error('[ForgotPassword]', err);
      return res.status(500).json({
        error: 'Could not send reset code. Check SMTP settings or use dev mode (empty SMTP_HOST).',
        details: process.env.NODE_ENV !== 'production' ? err.message : undefined,
      });
    }
  }
);

router.post(
  '/reset-password',
  [
    body('email').isEmail().normalizeEmail(),
    body('otp').isLength({ min: 6, max: 6 }),
    body('newPassword')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { email, otp, newPassword } = req.body;
    const userResult = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid OTP or email' });
    }

    const userId = userResult.rows[0].id;
    const otpRow = await query(
      `SELECT id, otp_hash FROM email_verification_otps
       WHERE user_id = $1 AND purpose = 'password_reset' AND used_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );

    if (otpRow.rows.length === 0) {
      return res.status(400).json({ error: 'OTP expired. Request a new code.' });
    }

    const valid = await verifyOtp(otp, otpRow.rows[0].otp_hash);
    if (!valid) return res.status(400).json({ error: 'Invalid OTP' });

    const newHash = await hashPassword(newPassword);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      userId,
    ]);
    await query('UPDATE email_verification_otps SET used_at = NOW() WHERE id = $1', [
      otpRow.rows[0].id,
    ]);

    res.json({ message: 'Password reset successfully. You can log in now.' });
  }
);

router.get('/', auth, requireRoles(ROLES.ADMIN), async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const roleFilter = req.query.role?.toUpperCase();
  const allowedRoles = ['ADMIN', 'INSPECTOR', 'USER'];
  const params = [];
  let where = '';
  if (roleFilter && allowedRoles.includes(roleFilter)) {
    where = ' WHERE role = $1';
    params.push(roleFilter);
  }

  const count = await query(`SELECT COUNT(*)::int AS count FROM users${where}`, params);
  const total = count.rows[0].count;

  const result = await query(
    `SELECT id, first_name, last_name, email, role, account_status, created_at
     FROM users${where} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  const data = result.rows.map((u) => ({
    id: u.id,
    firstName: u.first_name,
    lastName: u.last_name,
    email: u.email,
    role: u.role,
    accountStatus: u.account_status,
    createdAt: u.created_at,
  }));

  res.json(buildPaginatedResponse(data, total, page, limit));
});

module.exports = router;
