const db = require('./db');
const auth = require('./auth');
const roles = require('./roles');
const { createAuthMiddleware, requireRoles } = require('./middleware');

module.exports = {
  db,
  auth,
  roles,
  createAuthMiddleware,
  requireRoles,
};
