# Fire Extinguisher Management System (FEMS)

**TZW LTD** — A RESTful microservices app for managing fire extinguishers, inspections, maintenance, compliance reporting, and notifications.

Built with **Node.js**, **Express**, **PostgreSQL**, **JWT** authentication, and a **React** web UI. No Docker required.

---

## What this system does

| Area | What you can do |
|------|-----------------|
| **Users** | Register (with email OTP), login, profile, forgot password |
| **Roles** | **Admin** — full control; **Inspector** — assigned inspections; **User** — request inspections |
| **Extinguishers** | Admin CRUD; others can view |
| **Inspections** | Users request → Admin assigns inspector → Inspector completes |
| **Reports** | Dashboard stats, PDF/CSV export |
| **Notifications** | In-app alerts when inspections are scheduled |

---

## Prerequisites

- **Node.js** 18+ (you have v22 — good)
- **PostgreSQL** running locally
- **npm** (comes with Node)

---

## Step 1 — Install dependencies

Open PowerShell in the project folder:

```powershell
cd c:\Users\RCA_USER_21\Documents\fire_extinguishers_management_system

npm run install:all
npm run install:frontend
```

---

## Step 2 — Configure environment

```powershell
copy .env.example .env
```

Edit `.env` and set at least:

| Variable | Example | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | `postgresql://postgres:YOUR_PASSWORD@localhost:5432/fems_db` | PostgreSQL connection |
| `JWT_SECRET` | long random string (32+ chars) | Signs login tokens |

**Email (optional for OTP):**

- Leave `SMTP_HOST` empty → OTP codes print in the **user-service terminal** only.
- For real Gmail delivery, set `SMTP_HOST=smtp.gmail.com`, `SMTP_USER`, `SMTP_PASS` (app password), `SMTP_FROM` (same as `SMTP_USER`).

---

## Step 3 — Create the database

Create database `fems_db` in pgAdmin or:

```sql
CREATE DATABASE fems_db;
```

Then run:

```powershell
npm run db:init
```

If the database already exists and you only need workflow tables (OTP, activity logs):

```powershell
npm run db:migrate
```

Test connection:

```powershell
npm run db:test
```

---

## Step 4 — Start all backend services

```powershell
npm run start:all
```

Keep this terminal open. You should see **six** services, including:

```
User service running on http://localhost:3002
```

**If port 3002 is busy** (`EADDRINUSE`), stop old Node processes:

```powershell
3001,3002,3003,3004,3005,3006 | ForEach-Object {
  Get-NetTCPConnection -LocalPort $_ -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}
npm run start:all
```

### Service ports

| Service | Port | Swagger URL |
|---------|------|-------------|
| Auth | 3001 | http://localhost:3001/api-docs |
| User | 3002 | http://localhost:3002/api-docs |
| Extinguisher | 3003 | http://localhost:3003/api-docs |
| Inspection | 3004 | http://localhost:3004/api-docs |
| Reporting | 3005 | http://localhost:3005/api-docs |
| Notification | 3006 | http://localhost:3006/api-docs |

Health check example: http://localhost:3002/health → `{"service":"user-service","status":"ok"}`

---

## Step 5 — Start the web frontend (optional)

In a **second** terminal:

```powershell
npm run start:frontend
```

Open http://localhost:5173

**Demo logins** (after `db:init` seed):

| Email | Password | Role |
|-------|----------|------|
| `admin@tzw.ltd` | `Admin@123` | Admin |
| `inspector@tzw.ltd` | `Admin@123` | Inspector |
| `user@tzw.ltd` | `Admin@123` | User |

New users register via the UI and must verify email with OTP (terminal or real email).

---

## Testing with Swagger (step by step)

Swagger lets you call each API from the browser without Postman. **Each microservice has its own Swagger UI on its own port.**

### A. Get a JWT token (Auth service)

1. Open http://localhost:3001/api-docs  
2. Find **POST** `/api/auth/login`  
3. Click **Try it out**  
4. Request body example:

```json
{
  "email": "admin@tzw.ltd",
  "password": "Admin@123"
}
```

5. Click **Execute**  
6. Copy `accessToken` from the response (long string starting with `eyJ...`)

### B. Authorize other services (important)

Protected endpoints need the token **on that service’s Swagger page**:

1. Open the service you want to test (e.g. http://localhost:3002/api-docs for User service)  
2. Click the green **Authorize** button (top right)  
3. In the value field enter **only the token** (no `Bearer` prefix — the UI adds it)  
4. Click **Authorize**, then **Close**

Repeat **Authorize** on each port you use (3002, 3003, 3004, etc.). Tokens are not shared automatically between ports.

### C. Example tests by service

**User service (3002)** — after Authorize:

| Endpoint | Who | What to test |
|----------|-----|----------------|
| GET `/api/users/profile` | Any logged-in user | Your profile |
| GET `/api/users` | Admin only | List all users |
| POST `/api/users/register` | Public (no Authorize) | New user signup |

**Extinguisher service (3003)** — Admin token:

| Endpoint | Notes |
|----------|--------|
| GET `/api/extinguishers` | List extinguishers |
| POST `/api/extinguishers` | Create — use **Request body** JSON (not “No parameters”) |

Example body:

```json
{
  "serialNumber": "FE-001",
  "type": "ABC",
  "size": "2.5_LB",
  "location": "Building A - Floor 1",
  "status": "ACTIVE",
  "lastInspectionDate": "2026-01-15"
}
```

**Inspection service (3004)**:

| Endpoint | Role |
|----------|------|
| POST `/api/inspections` | User — request inspection |
| PATCH `/api/inspections/{id}/assign` | Admin — assign inspector |
| PATCH `/api/inspections/{id}/complete` | Inspector |

**Reporting service (3005)**:

| Endpoint | Purpose |
|----------|---------|
| GET `/api/reports/dashboard` | Summary stats |
| GET `/api/reports/export/{type}?format=pdf` | Download PDF |

### D. Common Swagger problems

| Problem | Fix |
|---------|-----|
| **401 Unauthorized** | Login again; **Authorize** on **this** port’s `/api-docs` |
| **403 Forbidden** | Wrong role (e.g. User calling Admin-only route) |
| **Cannot connect** | Run `npm run start:all`; check the right port |
| **Empty or “No parameters” on POST** | Expand the operation → use **Request body** → **Try it out** |
| **Profile works on 3001 but not 3002** | Profile is on **User service (3002)**, not Auth |

### E. Public endpoints (no Authorize)

- **POST** `/api/auth/login` (3001)  
- **POST** `/api/users/register` (3002)  
- **POST** `/api/users/verify-otp` (3002)  
- **POST** `/api/users/forgot-password` (3002)  

Password rules: min 8 characters, uppercase, lowercase, and a number (e.g. `Test@1234`).

---

## OTP and email during testing

| Mode | Where the OTP appears |
|------|------------------------|
| No SMTP in `.env` | **user-service** terminal (`========== EMAIL ==========`) |
| Gmail SMTP configured | Recipient’s **inbox** (and terminal in development) |

The OTP is sent to the **email address entered in the form**, not necessarily the Gmail account in `.env` (that account only **sends** mail).

Forgot password only sends an OTP if that email **exists** in the database (the API still returns a generic success message).

---

## Project structure

```
├── database/          # schema.sql, seed.sql, migrations
├── docs/              # ERD, deployment guide, API overview
├── shared/            # DB, JWT, email, OTP, middleware (used by all services)
├── services/
│   ├── auth-service/           # Port 3001
│   ├── user-service/           # Port 3002
│   ├── extinguisher-service/   # Port 3003
│   ├── inspection-service/     # Port 3004
│   ├── reporting-service/      # Port 3005
│   └── notification-service/   # Port 3006
├── frontend/          # React + Vite UI (port 5173)
├── scripts/           # start-all, db init/migrate
└── tests/
```

---

## Useful commands

| Command | Purpose |
|---------|---------|
| `npm run start:all` | Start all 6 APIs |
| `npm run start:frontend` | Start React UI |
| `npm run start:auth` | Start only auth service |
| `npm run start:user` | Start only user service |
| `npm run db:init` | Create tables + seed data |
| `npm run db:migrate` | Apply workflow migration |
| `npm run db:test` | Test PostgreSQL connection |

---

## Documentation

| Document | Description |
|----------|-------------|
| [docs/api-overview.md](docs/api-overview.md) | Microservices map |
| [docs/deployment-guide.md](docs/deployment-guide.md) | Full install & deploy |
| [docs/erd.md](docs/erd.md) | Database ERD |
| [docs/user-manual.md](docs/user-manual.md) | End-user guide |
| [docs/workflow-upgrades.md](docs/workflow-upgrades.md) | RBAC, OTP, pagination |

---

## License

MIT — TZW LTD academic/delivery project.
