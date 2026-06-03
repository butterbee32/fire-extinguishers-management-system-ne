/**
 * FEMS - OpenAPI/swagger-jsdoc options factory per microservice.
 * Exports createSwaggerOptions.
 */

const path = require('path');

/** swagger-jsdoc globs fail on Windows backslashes — use resolved forward-slash paths */
function normalizeApiPaths(apis) {
  return apis.map((entry) => path.resolve(entry).replace(/\\/g, '/'));
}

function createSwaggerOptions({ serviceName, port, apis }) {
  return {
    definition: {
      openapi: '3.0.0',
      info: {
        title: `TZW FEMS - ${serviceName}`,
        version: '1.0.0',
        description: `Fire Extinguisher Management System - ${serviceName}`,
        contact: { name: 'TZW LTD' },
      },
      servers: [{ url: `http://localhost:${port}`, description: 'Local development' }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
    apis: normalizeApiPaths(apis),
  };
}

module.exports = { createSwaggerOptions };
