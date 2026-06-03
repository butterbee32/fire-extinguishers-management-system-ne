# Database exports

This folder holds SQL dumps for submission or backup.

| File | Description |
|------|-------------|
| `fems_db_export.sql` | Full `pg_dump` of `fems_db` (schema + data). Restore with `psql` or pgAdmin. |

Regenerate on Windows (from project root, with `.env` set):

```powershell
.\database\backup.ps1
# Or copy the latest backup from database/backups/ to fems_db_export.sql
```

Timestamped backups also go to `database/backups/` (gitignored).
