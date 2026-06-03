/**
 * FEMS - Role constants, hierarchy, and access checks.
 * Exports ROLES, ROLE_HIERARCHY, hasRole.
 */

const ROLES = {
  ADMIN: 'ADMIN',
  INSPECTOR: 'INSPECTOR',
  USER: 'USER',
};

const ROLE_HIERARCHY = {
  ADMIN: ['ADMIN', 'INSPECTOR', 'USER'],
  INSPECTOR: ['INSPECTOR', 'USER'],
  USER: ['USER'],
};

function hasRole(userRole, allowedRoles) {
  return allowedRoles.includes(userRole);
}

module.exports = { ROLES, ROLE_HIERARCHY, hasRole };
