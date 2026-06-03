# User Manual — TZW LTD FEMS

## Roles

### Admin
- Manage users (`GET /api/users` on User Service)
- Register/update/delete extinguishers
- View all reports and exports
- Full system access

### Inspector
- Conduct inspections and mark complete
- Log maintenance activities
- Schedule inspections
- View reports

### User
- View extinguisher status (list/detail)
- Schedule inspections
- View own inspection history
- Update own profile

## Registration & Login

1. **Register** — `POST /api/users/register` with firstName, lastName, email, password.
2. **Login** — `POST /api/auth/login` with email and password.
3. Copy `accessToken` from the response.
4. Add header to requests: `Authorization: Bearer <accessToken>`.

## Fire Extinguishers

- **Register** (Admin/Inspector): `POST /api/extinguishers`
- **List**: `GET /api/extinguishers`
- **Details**: `GET /api/extinguishers/:id`
- **Update**: `PUT /api/extinguishers/:id`
- **Delete** (Admin): `DELETE /api/extinguishers/:id`

Types: `WATER`, `CO2`, `FOAM`, `DRY_CHEMICAL`  
Sizes: `2.5_LB`, `5_LB`, `9_LB`, `12_LB`

## Inspections

- **Schedule**: `POST /api/inspections` with extinguisherId, scheduledDate, scheduledTime
- Inspectors/admins receive notifications automatically
- **Complete** (Inspector): `PATCH /api/inspections/:id/complete`

## Maintenance

- **Log**: `POST /api/maintenance` with extinguisherId, actionTaken, maintenanceDate, issuesIdentified, notes

## Reports

| Report | Endpoint |
|--------|----------|
| Inventory | `GET /api/reports/inventory?period=daily\|monthly\|yearly` |
| Inspections | `GET /api/reports/inspections` |
| Compliance | `GET /api/reports/compliance` |
| Maintenance | `GET /api/reports/maintenance` |
| Dashboard | `GET /api/reports/dashboard` |

**Export** (CSV or PDF):

`GET /api/reports/export/inventory?format=csv`  
`GET /api/reports/export/compliance?format=pdf`

## Profile & Password

- View profile: `GET /api/users/profile`
- Update: `PUT /api/users/profile`
- Change password: `POST /api/users/change-password`
- Forgot password: `POST /api/users/forgot-password` (reset link logged to server console in dev)

## Notifications

- List: `GET /api/notifications`
- Mark read: `PATCH /api/notifications/:id/read`
