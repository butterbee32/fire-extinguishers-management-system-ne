# Deployment Guide

## Prerequisites

- **Node.js** 18+ (tested on 22.x)
- **PostgreSQL** 14+ (local install, no Docker required)
- **pg_dump** (for backups, optional)

## 1. PostgreSQL Setup

1. Install PostgreSQL from https://www.postgresql.org/download/windows/
2. Note your superuser password and ensure the service is running.
3. Create `.env` from the example:

```powershell
copy .env.example .env
```

Edit `.env`:

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/fems_db
JWT_SECRET=your-long-random-secret-at-least-32-characters
```

## 2. Install Dependencies

```powershell
cd fire_extinguishers_management_system
npm run install:all
```

## 3. Initialize Database

```powershell
npm run db:init
```

Generate admin password hash and update `database/seed.sql` if needed:

```powershell
node scripts/hash-password.js Admin@123
```

Default seed admin: `admin@tzw.ltd` / `Admin@123` (after running hash script and updating seed).

## 4. Start Services

**All services (one terminal):**

```powershell
npm run start:all
```

**Individual services:**

| Service | Port | Command |
|---------|------|---------|
| Auth | 3001 | `npm run start:auth` |
| User | 3002 | `npm run start:user` |
| Extinguisher | 3003 | `npm run start:extinguisher` |
| Inspection | 3004 | `npm run start:inspection` |
| Reporting | 3005 | `npm run start:reporting` |
| Notification | 3006 | `npm run start:notification` |

## 5. Swagger / OpenAPI

Each service exposes interactive docs:

- http://localhost:3001/api-docs — Authentication
- http://localhost:3002/api-docs — Users
- http://localhost:3003/api-docs — Extinguishers
- http://localhost:3004/api-docs — Inspections & Maintenance
- http://localhost:3005/api-docs — Reports
- http://localhost:3006/api-docs — Notifications

## 6. Database Backup

```powershell
$env:DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@localhost:5432/fems_db"
.\database\backup.ps1
```

Backups are written to `database/backups/`.

## 7. Production Notes

- Use HTTPS behind a reverse proxy (IIS, nginx, or cloud load balancer).
- Set strong `JWT_SECRET` and restrict PostgreSQL network access.
- Run each service as a Windows Service or use PM2: `pm2 start scripts/ecosystem.config.js` (optional).
- Point `NOTIFICATION_SERVICE_URL` to the notification service internal URL.

## 8. Quick API Test Flow

1. `POST http://localhost:3002/api/users/register` — create user
2. `POST http://localhost:3001/api/auth/login` — get JWT
3. Use `Authorization: Bearer <token>` on protected routes
4. `GET http://localhost:3005/api/reports/dashboard` — dashboard data
5. `GET http://localhost:3005/api/reports/export/inventory?format=pdf` — PDF export
