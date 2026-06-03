# Workflow Upgrades — Testing Guide

## Apply database migration

```powershell
npm run db:migrate
npm install --prefix shared
npm run install:all
```

Restart all services and frontend.

## Role responsibilities

| Action | Admin | Inspector | User |
|--------|-------|-----------|------|
| Create extinguishers | Yes | No | No |
| Register inspectors | Yes | No | No |
| Assign inspections | Yes | No | No |
| Request inspection | Yes | No | Yes |
| View assigned inspections | All | Own only | Own requests |
| Complete inspection | Yes | Assigned | No |
| Log maintenance | Yes | Yes | No |
| Full reports | Yes | Yes | Summary only |
| Activity logs | Yes | No | No |

## OTP registration flow

1. Register at `/register` → redirects to `/verify-otp`
2. Check **user-service terminal** for 6-digit OTP (dev mode without SMTP)
3. Verify OTP → login

## Password recovery

1. `/forgot-password` → OTP in console or email
2. Enter OTP + new password

## JWT

- Default expiry: **48h** (`JWT_EXPIRES_IN` in `.env`)
- Expired token returns: `Token expired — please log in again`

## Pagination

List endpoints accept `?page=1&limit=10` and return `{ data, pagination }`.

## Git push (manual)

```powershell
git add .
git commit -m "Workflow upgrades: RBAC, OTP, pagination, activity logs, UI themes"
git push origin main
```

## Database backup

```powershell
$env:DATABASE_URL = "your-connection-string"
.\database\backup.ps1
```
