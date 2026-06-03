/**
 * FEMS - Standard HTTP error responses and Express error handler.
 * Exports validationError, notFound, forbidden, conflict, expressErrorHandler.
 */

function validationError(res, errors) {
  const messages = errors.array().map((e) => e.msg);
  return res.status(400).json({
    error: messages.join(' '),
    errors: errors.array(),
  });
}

function notFound(res, message = 'Resource not found') {
  return res.status(404).json({ error: message });
}

function forbidden(res, message = 'Insufficient permissions') {
  return res.status(403).json({ error: message });
}

function conflict(res, message) {
  return res.status(409).json({ error: message });
}

function expressErrorHandler(err, _req, res, _next) {
  console.error('[Error]', err);

  if (err.message?.includes('CORS blocked')) {
    return res.status(403).json({ error: 'CORS: origin not allowed' });
  }

  if (err.code === '23505') {
    return res.status(409).json({ error: 'Duplicate record — already exists' });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
}

module.exports = {
  validationError,
  notFound,
  forbidden,
  conflict,
  expressErrorHandler,
};
