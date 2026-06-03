/**
 * FEMS - JWT authentication and role-based route guards.
 * Exports createAuthMiddleware, requireRoles.
 */

const { verifyToken } = require('./auth');
const { hasRole } = require('./roles');

function createAuthMiddleware({ optional = false } = {}) {
  return (req, res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      if (optional) return next();
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = header.slice(7);
    try {
      const decoded = verifyToken(token);
      if (decoded.type === 'refresh') {
        return res.status(401).json({ error: 'Invalid token type' });
      }
      req.user = {
        id: decoded.sub,
        email: decoded.email,
        role: decoded.role,
      };
      next();
    } catch (err) {
      if (optional) return next();
      const msg =
        err.name === 'TokenExpiredError'
          ? 'Token expired — please log in again'
          : 'Invalid or expired token';
      return res.status(401).json({ error: msg });
    }
  };
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!hasRole(req.user.role, allowedRoles)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

module.exports = { createAuthMiddleware, requireRoles };
