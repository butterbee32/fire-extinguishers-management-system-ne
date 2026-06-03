# Microservices & API Overview

## Services

| # | Service | Port | Responsibility |
|---|---------|------|----------------|
| 1 | Authentication | 3001 | Login, logout, refresh, token validation |
| 2 | User Management | 3002 | Registration, profile, password reset, admin user list |
| 3 | Fire Extinguisher | 3003 | CRUD for extinguishers |
| 4 | Inspection & Maintenance | 3004 | Schedule inspections, log maintenance |
| 5 | Reporting | 3005 | Real-time reports, PDF/CSV export |
| 6 | Notification | 3006 | In-app notifications for personnel |

## Technology Stack

- **Runtime**: Node.js + Express
- **Database**: PostgreSQL (single database, shared schema)
- **Auth**: JWT (access + refresh tokens), bcrypt password hashing
- **API Docs**: Swagger UI per service (OpenAPI 3.0)
- **Deployment**: Native processes (no Docker)

## Inter-Service Communication

- Clients call each service directly (or via API gateway in production).
- Inspection service calls Notification service HTTP API when inspections are scheduled.
- All services validate JWT using shared `JWT_SECRET`.

## OpenAPI

Live documentation is served at `/api-docs` on each service. Export OpenAPI JSON from Swagger UI for submission artifacts.
