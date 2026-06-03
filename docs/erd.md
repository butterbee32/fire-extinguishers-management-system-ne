# Entity Relationship Diagram (ERD)

## TZW LTD Fire Extinguisher Management System

```mermaid
erDiagram
    users ||--o{ refresh_tokens : has
    users ||--o{ password_reset_tokens : has
    users ||--o{ notifications : receives
    users ||--o{ inspections : requests
    users ||--o{ inspections : performs
    users ||--o{ maintenance_logs : performs

    fire_extinguishers ||--o{ inspections : scheduled_for
    fire_extinguishers ||--o{ maintenance_logs : maintained

    users {
        uuid id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar password_hash
        varchar role
        timestamptz created_at
        timestamptz updated_at
    }

    fire_extinguishers {
        uuid id PK
        varchar serial_number UK
        varchar location
        varchar type
        varchar size
        date installation_date
        date expiry_date
        varchar status
    }

    inspections {
        uuid id PK
        uuid extinguisher_id FK
        date scheduled_date
        time scheduled_time
        varchar status
        uuid inspector_id FK
        uuid requested_by FK
        text notes
        timestamptz completed_at
    }

    maintenance_logs {
        uuid id PK
        uuid extinguisher_id FK
        uuid inspector_id FK
        varchar action_taken
        date maintenance_date
        text issues_identified
        text notes
    }

    notifications {
        uuid id PK
        uuid user_id FK
        varchar type
        varchar title
        text message
        boolean read
    }

    refresh_tokens {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
    }

    password_reset_tokens {
        uuid id PK
        uuid user_id FK
        varchar token_hash
        timestamptz expires_at
        timestamptz used_at
    }
```

## Table Relationships

| Parent | Child | Relationship |
|--------|-------|--------------|
| users | refresh_tokens | 1:N |
| users | password_reset_tokens | 1:N |
| users | notifications | 1:N |
| users | inspections (requested_by) | 1:N |
| users | inspections (inspector_id) | 1:N |
| users | maintenance_logs | 1:N |
| fire_extinguishers | inspections | 1:N |
| fire_extinguishers | maintenance_logs | 1:N |

## Indexes

- `users.email` — unique login lookup
- `fire_extinguishers.serial_number` — unique asset ID
- `fire_extinguishers.expiry_date` — compliance queries
- `inspections.status`, `inspections.scheduled_date` — reporting
- `notifications(user_id, read)` — inbox queries
