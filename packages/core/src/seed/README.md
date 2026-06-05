# Seed data

| Export | Purpose |
|--------|---------|
| `getBackupDemoProject()` | Outdoor LPR fixture for **unit tests** and `GET /api/demo/backup` |
| `getDemoProject()` | Alias of backup (deprecated) |
| `demoComponents` | Raw component array for the backup fixture |

**Primary product demo:** Indoor Edge AI kiosk built from **user product links** → `POST /api/extract` → `analyze()`.

Do not treat this folder as the catalog users pick parts from in production.
