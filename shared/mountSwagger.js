/**
 * FEMS - Mounts Swagger UI and /api-docs.json on an Express app.
 * Exports mountSwagger.
 */

function mountSwagger(app, swaggerUi, swaggerSpec) {
  app.get('/api-docs.json', (_req, res) => res.json(swaggerSpec));

  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      explorer: true,
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        docExpansion: 'list',
        filter: true,
        tryItOutEnabled: true,
      },
      customCss: `
        .swagger-ui .response-body,
        .swagger-ui .responses-wrapper pre,
        .swagger-ui .microlight,
        .swagger-ui .highlight-code pre {
          color: #e8e8e8 !important;
          background: #2b2b2b !important;
        }
        .swagger-ui .response-col_status {
          font-weight: bold;
        }
        .swagger-ui .opblock-body pre {
          color: #333 !important;
        }
      `,
    })
  );
}

module.exports = { mountSwagger };
