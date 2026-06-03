/**
 * FEMS - Authentication API routes (login, refresh, logout).
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../../../../shared/db');
const {
  signAccessToken,
  signRefreshToken,
  verifyToken,
  comparePassword,
  hashToken,
} = require('../../../../shared/auth');
const { createAuthMiddleware } = require('../../../../shared/middleware');
const { validationError } = require('../../../../shared/errorHandler');
const { logActivity } = require('../../../../shared/activityLog');

const router = express.Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Authentication]
 *     summary: User login
 *     security: []
 */
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return validationError(res, errors);

    const { email, password } = req.body;
    const result = await query(
      `SELECT id, email, password_hash, role, first_name, last_name, account_status
       FROM users WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.account_status === 'PENDING_VERIFICATION') {
      return res.status(403).json({
        error: 'Email not verified. Please complete OTP verification.',
        code: 'PENDING_VERIFICATION',
      });
    }

    const payload = { sub: user.id, email: user.email, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    const refreshHash = hashToken(refreshToken);
    const expires = new Date();
    expires.setDate(expires.getDate() + 7);

    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
      [user.id, refreshHash, expires]
    );

    await logActivity({
      userId: user.id,
      action: 'USER_LOGIN',
      details: { email: user.email },
      ipAddress: req.ip,
    });

    res.json({
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRES_IN || '48h',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
        accountStatus: user.account_status,
      },
    });
  }
);

router.post('/logout', createAuthMiddleware({ optional: true }), async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    const refreshHash = hashToken(refreshToken);
    await query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
      [refreshHash]
    );
  }
  if (req.user?.id) {
    await logActivity({
      userId: req.user.id,
      action: 'USER_LOGOUT',
      ipAddress: req.ip,
    });
  }
  res.json({ message: 'Logged out successfully' });
});

router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'refreshToken is required' });
  }

  let decoded;
  try {
    decoded = verifyToken(refreshToken);
    if (decoded.type !== 'refresh') {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
  } catch (err) {
    const msg =
      err.name === 'TokenExpiredError'
        ? 'Refresh token expired — please log in again'
        : 'Invalid or expired refresh token';
    return res.status(401).json({ error: msg });
  }

  const refreshHash = hashToken(refreshToken);
  const stored = await query(
    `SELECT id FROM refresh_tokens
     WHERE token_hash = $1 AND user_id = $2 AND revoked_at IS NULL AND expires_at > NOW()`,
    [refreshHash, decoded.sub]
  );

  if (stored.rows.length === 0) {
    return res.status(401).json({ error: 'Refresh token revoked or expired' });
  }

  const accessToken = signAccessToken({
    sub: decoded.sub,
    email: decoded.email,
    role: decoded.role,
  });

  res.json({ accessToken, expiresIn: process.env.JWT_EXPIRES_IN || '48h' });
});

router.get('/validate', createAuthMiddleware(), (req, res) => {
  res.json({ valid: true, user: req.user });
});

module.exports = router;
