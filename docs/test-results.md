# API Test Results

## How to Run Tests

1. Start PostgreSQL and run `npm run db:init`
2. Start all services: `npm run start:all`
3. Run: `npm test`

## Manual Test Checklist

| # | Test | Method | Expected |
|---|------|--------|----------|
| 1 | Health checks | GET `/health` on each port | 200, `status: ok` |
| 2 | Register user | POST `:3002/api/users/register` | 201 |
| 3 | Duplicate email | POST register same email | 409 |
| 4 | Login | POST `:3001/api/auth/login` | 200 + tokens |
| 5 | Invalid login | POST login wrong password | 401 |
| 6 | Validate token | GET `:3001/api/auth/validate` + Bearer | 200 |
| 7 | Create extinguisher | POST `:3003/api/extinguishers` | 201 |
| 8 | List extinguishers | GET `:3003/api/extinguishers` | 200 array |
| 9 | Schedule inspection | POST `:3004/api/inspections` | 201 + notification |
| 10 | Log maintenance | POST `:3004/api/maintenance` | 201 |
| 11 | Inventory report | GET `:3005/api/reports/inventory` | 200 |
| 12 | Export CSV | GET `:3005/api/reports/export/inventory?format=csv` | CSV file |
| 13 | Export PDF | GET `:3005/api/reports/export/compliance?format=pdf` | PDF file |
| 14 | RBAC deny | USER role DELETE extinguisher | 403 |
| 15 | Forgot password | POST `:3002/api/users/forgot-password` | 200 |

## Security Validation

- Passwords stored as bcrypt hashes (never plain text)
- JWT required on protected routes
- Refresh tokens revoked on logout
- Role checks on admin-only endpoints

Record your run date and pass/fail in your submission appendix.
