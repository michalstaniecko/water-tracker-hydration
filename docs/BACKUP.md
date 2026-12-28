# Backup

Data lives on the device only. The user can move or protect it with a JSON file, from **Settings → Backup**.

## Export

`stores/backup.ts` → `exportDataAsJSON()` writes `hydration_backup_YYYY-MM-DD.json` and opens the system share sheet. The file holds the water history, the settings and the onboarding status, plus `exportDate` and `version`.

## Import

`importDataFromJSON()` lets the user pick a file, replaces the stored data with its content and reloads the water and setup stores. Dates in several common formats are normalised to `DD/MM/YYYY`. A file without `version` is rejected.

See [backup-example.json](./backup-example.json) for a sample file.

## Files from older versions

- `gamificationData` (achievements, removed from the app) is ignored on import.
- Older versions also kept seven hidden daily backups under `autoBackup_YYYY-MM-DD`. They could not be restored from the app. `removeLegacyAutoBackups()` deletes them on start.
