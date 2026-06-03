/**
 * FEMS - Reporting and analytics service entry point.
 * Routes: /api/reports, /health, /api-docs.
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

const reportRoutes = require('./routes/reports');

const PORT = process.env.REPORTING_SERVICE_PORT || 3005;
const app = express();

app.use(corsMiddleware);
app.use(express.json());
app.set('trust proxy', 1);

const swaggerSpec = swaggerJsdoc(
  createSwaggerOptions({
    serviceName: 'Reporting Service',
    port: PORT,
    apis: [path.join(__dirname, 'routes/*.js')],
  })
);

mountSwagger(app, swaggerUi, swaggerSpec);
app.get('/health', (_req, res) =>
  res.json({ service: 'reporting-service', status: 'ok' })
);
app.use('/api/reports', reportRoutes);

app.use(expressErrorHandler);

app.listen(PORT, () => {
  console.log(`Reporting service running on http://localhost:${PORT}`);
  console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});
