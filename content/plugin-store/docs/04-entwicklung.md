---
title: "Entwicklung"
description: "Lokales Setup, Architektur, Datenbank-Schema, API-Vertrag sowie Build-, Test- und Release-Workflow von SidelineOS-plugin-store."
section: entwicklung
order: 10
pluginId: "plugin-store"
category: "core"
audience:
  - developer
---

# Entwicklung

## Lokales Setup & Befehle

Voraussetzung ist **Node.js >= 22**.

```bash
npm install
npm run dev           # Standalone-Vorschau mit In-Memory-Core-Runtime (Port 3000)
npm run lint          # TypeScript-Typprüfung (tsc --noEmit)
npm test              # Baut das Plugin und führt alle node:test-Tests aus
npm run build:plugin  # Erzeugt dist/client.js, dist/client.css und dist/server.js
npm run pack:plugin   # Erzeugt build-release/plugin-store.tar.gz (+ .sha256 & plugin.json)
```

## Architektur

- **`src/client.tsx` / `src/components/`:** React-UI für das System-Panel `store-catalog` (`/admin/system/store`). Alle Styles sind über `scripts/build.mjs` auf `.sideline-plugin-store-root` isoliert und beziehen React, Lucide sowie `@sidelineos/plugin-sdk` über die Core-ImportMap.
- **`src/server.ts`:** Backend-Router für den `system`-Scope (`SidelineBackendPlugin`). Erzwingt `req.scope === 'system'`, `ctx.user.istSysadmin` sowie die Capability-Grenzen.
- **`src/services/officialCatalog.ts`:** Striktes SDK-v3.0-Parsing externer Katalog-Indizes inkl. Validierung von `catalogCategory`, `scopes` (`user` | `space` | `global`) und Icons.
- **`src/services/githubReleases.ts`:** GitHub-Release-Abfrage mit 30-Minuten-TTL-Cache, ETag (`304 Not Modified`), Schutz vor ETag-Cache-Poisoning und striktem SDK-v3.0-Filter.
- **`src/services/storeOperations.ts`:** Kernlogik für Übersicht, Katalog-Quellen, Update-Check, atomares Upgrade (`upgradePlugin`), Rollback (`rollbackPlugin`), Installationshistorie und Schutz vor Selbst-Deaktivierung/-Deinstallation.
- **`src/services/ssrfGuard.ts`:** URL-Validierung gegen SSRF-Angriffe.

## Datenbank-Schema (`plugin_plugin_store`)

Die Migrationen liegen unter `migrations/` und werden im Backend-Bundle registriert:

1. `001_plugin_store_schema.sql`: Legt `catalog_sources`, `release_cache` und `install_history` an.
2. `002_drop_scope_directory.sql`: Entfernt die in v0.3.0 obsolete Tabelle `scope_directory`.

## API-Endpunkte (`/api/v3/plugins/plugin-store/system/*`)

Alle Endpunkte erfordern `scope: 'system'` und Sysadmin-Rechte. Bis auf `GET /status` erfordern alle Routen zusätzlich eine freigegebene `core:plugins-manage`-Capability.

| Methode | Pfad | Beschreibung |
|---|---|---|
| `GET` | `/status` | Prüft Capability-Status und liefert KPI-Zähler sowie Admin-Pfade |
| `GET` | `/overview` | Katalog, installierte Plugins, offene Capabilities und Katalog-Quellen |
| `GET` | `/catalog-sources` | Liste aller konfigurierten Katalog-Quellen |
| `POST` | `/catalog-sources` | Neue externe Katalog-Quelle (HTTPS) anlegen und initial laden |
| `PATCH` | `/catalog-sources/:id` | Bezeichnung oder Aktiv-Status ändern |
| `POST` | `/catalog-sources/:id/sync` | Katalog-Quelle manuell synchronisieren |
| `DELETE` | `/catalog-sources/:id` | Benutzerdefinierte Katalog-Quelle entfernen |
| `POST` | `/updates/check` | GitHub-Releases prüfen (`{ pluginId?, force? }`) |
| `POST` | `/plugins/install` | Plugin installieren oder atomar aktualisieren (`{ pluginId?, archiveUrl? }`) |
| `GET` | `/plugins/:id/history` | Installationsverlauf eines Plugins abrufen |
| `POST` | `/plugins/:id/rollback` | Atomarer Rollback oder Rollback auf `historyId` |
| `PATCH` | `/plugins/:id/enabled` | Plugin global aktivieren/deaktivieren (`{ enabled }`) |
| `DELETE` | `/plugins/:id` | Plugin deinstallieren |

### Ausgehende Core-Schnittstellen

- `ctx.coreAdmin.plugins`: `listInstalled`, `setEnabledGlobally`, `installArchiveUrl`, `upgradePlugin`, `rollbackPlugin`, `uninstall`
- `GET /api/v3/admin/system/updates/check`: Liest optional den Core-Update-Status für die Statuskarte im Store.

## Release- & Dokumentations-Workflows

- **`.github/workflows/release.yml`:** Baut bei jedem `v*`-Tag das Plugin, übernimmt die Tag-Version in `plugin.json` und `package.json`, führt `lint` + `test` aus und veröffentlicht `plugin-store.tar.gz`, `.sha256` und `plugin.json` als GitHub Release.
- **`.github/workflows/sync-docs.yml`:** Spiegelt `README.md`, `docs/**` sowie eine generierte `meta.json` automatisch nach `moritztw/SidelineOS` unter `content/plugin-store/`.
