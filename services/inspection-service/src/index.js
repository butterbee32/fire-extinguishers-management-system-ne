/**
 * FEMS - Inspection and maintenance service entry point.
 * Routes: /api/inspections, /api/maintenance, /health, /api-docs.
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

const inspectionRoutes = require('./routes/inspections');
const maintenanceRoutes = require('./routes/maintenance');

const PORT = process.env.INSPECTION_SERVICE_PORT || 3004;
const app = express();

app.use(corsMiddleware);
app.use(express.json());
app.set('trust proxy', 1);

const swaggerSpec = swaggerJsdoc(
  createSwaggerOptions({
    serviceName: 'Inspection & Maintenance Service',
    port: PORT,
    apis: [path.join(__dirname, 'routes/*.js')],
  })
);

mountSwagger(app, swaggerUi, swaggerSpec);
app.get('/health', (_req, res) =>
  res.json({ service: 'inspection-service', status: 'ok' })
);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/maintenance', maintenanceRoutes);

app.use(expressErrorHandler);

app.listen(PORT, () => {
  console.log(`Inspection service running on http://localhost:${PORT}`);
  console.log(`Swagger: http://localhost:${PORT}/api-docs`);
});
