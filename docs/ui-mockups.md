# UI Mockups Specification

Use these specifications to build screens in **Figma** (or any design tool). Suggested frame size: **1440×900** desktop.

## Design Tokens

| Token | Value |
|-------|-------|
| Primary | `#C41E3A` (fire safety red) |
| Secondary | `#1A365D` (navy) |
| Background | `#F7FAFC` |
| Surface | `#FFFFFF` |
| Success | `#38A169` |
| Warning | `#D69E2E` |
| Error | `#E53E3E` |
| Font | Inter or system sans |

---

## 1. User Registration

- Centered card (400px wide)
- Logo + “TZW LTD — Create Account”
- Fields: First Name, Last Name, Email, Password (with strength hint)
- Primary button: **Register**
- Link: “Already have an account? Sign in”

---

## 2. Login

- Same layout as registration
- Fields: Email, Password
- **Remember me** checkbox
- Link: **Forgot password?**
- Primary button: **Sign In**

---

## 3. Dashboard

- **Sidebar**: Dashboard, Extinguishers, Inspections, Maintenance, Reports, Notifications, Profile
- **Top bar**: search, user avatar, role badge
- **KPI cards** (4): Total Extinguishers, Pending Inspections, Overdue, Expired Units
- **Charts**: inspections by status (donut), inventory by type (bar)
- **Recent activity** table

---

## 4. Fire Extinguisher Management

- **List page**: data table (Serial, Location, Type, Size, Status, Expiry, Actions)
- Filters: status, type, location search
- **Add/Edit modal**: all registration fields + date pickers
- Status badges: Active (green), Expired (red), Maintenance (amber)

---

## 5. Inspection Scheduling

- **Calendar view** + list toggle
- **Schedule form**: extinguisher dropdown, date picker, time picker, optional inspector, notes
- **Tabs**: Pending | Completed | Overdue
- Row actions: Mark Complete (inspectors)

---

## 6. Reports

- Report type cards: Inventory, Inspections, Compliance, Maintenance
- Period selector: Daily / Monthly / Yearly
- Preview table + **Export CSV** / **Export PDF** buttons
- Compliance section: expired list + 90-day upcoming expirations

---

## Figma File Structure (recommended pages)

1. `00 - Design System`
2. `01 - Auth` (Register, Login, Forgot Password)
3. `02 - Dashboard`
4. `03 - Extinguishers`
5. `04 - Inspections`
6. `05 - Reports`

Link exported PNGs or the Figma share URL in your project submission README.
