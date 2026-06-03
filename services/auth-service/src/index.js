/**
 * FEMS - Authentication service entry point.
 * Routes: /api/auth, /health, /api-docs.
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

const authRoutes = require('./routes/auth');

const PORT = process.env.AUTH_SERVICE_PORT || 3001;
const app = express();

app.use(corsMiddleware);
app.use(express.json());
app.set('trust proxy', 1);

const swaggerSpec = swaggerJsdoc(
  createSwaggerOptions({
    serviceName: 'Authentication Service',
    port: PORT,
    apis: [path.join(__dirname, 'routes/*.js')],
  })
);

mountSwagger(app, swaggerUi, swaggerSpec);
app.get('/health', (_req, res) => res.json({ service: 'auth-service', status: 'ok' }));
app.use('/api/auth', authRoutes);

app.use(expressErrorHandler);

app.listen(PORT, () => {
  console.log(`Auth service running on http://localhost:${PORT}`);
  console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});
