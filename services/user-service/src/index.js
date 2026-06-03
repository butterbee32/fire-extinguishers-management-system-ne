/**
 * FEMS - User management service entry point.
 * Routes: /api/users, /api/activity-logs, /health, /api-docs.
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const express = require('express');
const { corsMiddleware } = require('../../../shared/cors');
const { expressErrorHandler } = require('../../../shared/errorHandler');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const { createSwaggerOptions } = require('../../../shared/swagger');
const { mountSwagger } = require('../../../shared/mountSwagger');

const userRoutes = require('./routes/users');
const logRoutes = require('./routes/logs');

const PORT = process.env.USER_SERVICE_PORT || 3002;
const app = express();

app.use(corsMiddleware);
app.use(express.json());
app.set('trust proxy', 1);

const swaggerSpec = swaggerJsdoc(
  createSwaggerOptions({
    serviceName: 'User Management Service',
    port: PORT,
    apis: [path.join(__dirname, 'routes/*.js')],
  })
);

mountSwagger(app, swaggerUi, swaggerSpec);
app.get('/health', (_req, res) => res.json({ service: 'user-service', status: 'ok' }));
app.use('/api/users', userRoutes);
app.use('/api/activity-logs', logRoutes);

app.use(expressErrorHandler);

app.listen(PORT, () => {
  console.log(`User service running on http://localhost:${PORT}`);
  console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});
