---
title: "Entwicklung"
description: "Lokales Setup, Architektur, SDK-v3.0-Muster, Build/Test/Release-Pipeline und Migrationsleitfaden (v2.0 auf v3.0)."
section: entwicklung
order: 40
pluginId: "templateplugin"
category: "dev"
audience:
  - developer
---

# Entwicklung – `SidelineOS-templateplugin` (SDK v3.0)

Dieses Dokument dient als technische Referenz zum Ableiten neuer SidelineOS-Plugins aus diesem Template sowie zur Migration bestehender SDK-v2.0-Plugins auf **SDK `v3.0`** (**Core `v0.3.0`**).

## 1. Lokales Setup & Skripte

Voraussetzung: **Node.js 22+** (oder Bun).

```bash
npm install
npm run dev         # Lokaler Host-Vorschauserver auf http://localhost:3000 (Client + Server live)
npm run lint        # TypeScript-Prüfung (tsc --noEmit)
npm test            # Client- & Server-Build + Contract- & Verhaltens-Tests (node:test)
npm run pack:plugin # USTAR .tar.gz + .sha256 + plugin.json -> build-release/
```

> **Wichtig zu `@sidelineos/plugin-sdk`:** Das Paket ist nicht auf `npmjs.org` veröffentlicht und darf **nicht** in `dependencies` oder `peerDependencies` der `package.json` stehen. Im Browser liefert der Core das SDK über die ImportMap (`/api/v3/plugins/runtime/_shared/sdk.js`); für TypeScript und CI bringt dieses Repository den vollständigen Vertrag in `src/sdk.d.ts` mit.

## 2. Repository-Struktur

```text
├── .github/workflows/
│   ├── release.yml                  # Build, Lint, Test, USTAR .tar.gz Release-Asset
│   └── sync-docs.yml                # Docs-as-Code-Sync -> moritztw/SidelineOS/content/templateplugin/
├── docs/
│   ├── assets/sidelineos-logo.svg   # Einheitliches Projekt-Logo
│   ├── 01-ueberblick.md             # Sektion 01: Überblick
│   ├── 02-nutzer-dokumentation.md   # Sektion 02: Nutzer Dokumentation
│   ├── 03-administration.md         # Sektion 03: Administration
│   └── 04-entwicklung.md            # Sektion 04: Entwicklung (diese Datei)
├── plugin.json                      # Single Source of Truth (SDK v3.0 Manifest)
├── scripts/
│   ├── build.mjs                    # esbuild -> dist/client.js (6 Externals) & dist/server.js (autark)
│   ├── dev.mjs                      # Lokale SDK-v3.0-Host-Vorschau inkl. In-Memory-DB & Live-API
│   └── pack.mjs                     # USTAR .tar.gz (<= 50 MiB) + SHA-256
├── src/
│   ├── sdk.d.ts                     # Vollständiger @sidelineos/plugin-sdk v3.0 Typvertrag
│   ├── client/index.tsx             # definierePlugin (HauptAnsicht + EntityEmbed)
│   └── server/
│       ├── index.ts                 # SidelineBackendPlugin (Zero-Runtime-SDK, CRUD, Grants, Entities)
│       └── migrations.ts            # Vorwärtskompatible SQL-Migrationen (plugin_templateplugin)
└── tests/
    └── plugin.test.mjs              # Contract-, Sicherheits-, Pack- & Docs-as-Code-Tests
```

## 3. Verbindliche Architektur- & Build-Verträge

### Frontend (`dist/client.js`)
- **6 Core-ImportMap-Externals:** `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, `lucide-react`, `@sidelineos/plugin-sdk` werden in `scripts/build.mjs` strikt externalisiert.
- **Theme Engine 2.0 & Layout:** Root-Container nutzen `w-full space-y-6`, Haupttitel `h1` mit `font-display text-2xl font-semibold tracking-tight text-sl-heading`, semantische Core-Klassen (`.sl-panel`, `.sl-card`, `.sl-input`, `.sl-btn-primary`, `.sl-btn-secondary`, `.sl-btn-ghost`) und Tokens (`bg-sl-canvas`, `bg-sl-surface`, `bg-sl-surface-2`, `border-sl-border`, `text-sl-heading`, `text-sl-text`, `text-sl-muted`, `font-mono tabular-nums`).
- **Keine Browser-Dialoge:** Kein `window.alert`, `window.confirm`, `window.prompt` oder `window.open` (bricht in iFrames/WebViews).

### Backend (`dist/server.js`)
- **Zero-Runtime-SDK:** `src/server/index.ts` nutzt ausschließlich `import type` aus `@sidelineos/plugin-sdk` und exportiert `backendPlugin` sowie `default`. Dadurch startet `dist/server.js` im isolierten `PLUGIN_DATA_DIR` des Cores ohne eigene `node_modules`.
- **SQL-Isolation:** Alle Abfragen sind parametrisiert (`$1`, `$2`, …) und laufen im isolierten Schema `plugin_<slug>`. Migrationen sind streng vorwärtskompatibel (Expand-and-Contract).

## 4. API-Endpunkte & SDK-v3.0-Hooks im Template

Basis-URLs im Core-Gateway:
- Persönlicher Scope: `/api/v3/plugins/templateplugin/me/*`
- Space-Scope: `/api/v3/plugins/templateplugin/spaces/:spaceId/*`

| Methode & Pfad | Beschreibung | Sicherheitsprüfung |
| :--- | :--- | :--- |
| `GET /status` | Liefert aktiven Scope, Space, Rolle, Tags, Read-Only/Lock-Status und Eintragszahl | Scope-Mitgliedschaft durch Core |
| `GET /notes` | Listet eigene Scope-Notizen + über `ctx.grants` freigegebene Einträge | `(scope_type, scope_id)` + `ctx.grants.listAccessibleForCurrentUser` |
| `POST /notes` | Erstellt eine Notiz und emittiert `ctx.metrics.increment('note_created')` | Blockiert bei `isReadOnly` (`409`/`423`) und `GUEST` (`403`) |
| `DELETE /notes/:id` | Löscht eine Notiz und emittiert `ctx.metrics.increment('note_deleted')` | Nur Ersteller, `SPACE_ADMIN` oder `STAFF`; kein Read-Only |
| `GET / POST / DELETE /notes/:id/grants` | Liest, erstellt oder widerruft Principal-Freigaben (`user:*`, `space:*`, `space-role:*`) | Principal-Regex + Eigentümer-/Admin-Prüfung |

### Implementierte Backend-Hooks
- **`searchEntities(query, ctx)`:** Durchsucht persönlichen Scope + alle `ctx.memberSpaces` für die globale Core-Suche (`⌘K`, max. 10 Treffer, 800 ms Timeout).
- **`listPickableEntities(params, ctx)`:** Speist den globalen Core-Entity-Picker (`GET /api/v3/entities/pick`).
- **`resolveEntities(params, ctx)`:** Batch-Auflösung für konkrete Notizen (`sideline://templateplugin/note/<id>`) und das dynamische Preset (`sideline://templateplugin/preset/latest-note` inkl. `subjectMode`: `space`, `viewer`, `pin_creator`, `member`). Verweigert unbefugte Zugriffe ohne Titel-Leak (`accessible: false`, `unavailableReason: 'FORBIDDEN'`).

## 5. Weitere Plugin-Typen aus diesem Template ableiten

1. **Storage-Uploads (Multi-Pool & 2-Ebenen-Migration):**
   - `storage:space-rw` und/oder `storage:user-rw` in `plugin.json` ergänzen.
   - `ctx.storage.getSignedUploadUrl({ objectPath, contentType, sizeBytes, targetNodeId?, entityUri })` nutzen; Pools über `ctx.storage.listAvailablePools()`, In-Scope-Migration über `ctx.storage.migrateObjects(...)` und Scope-Kopie über `ctx.storage.copyObjectsToScope(...)`.
2. **Kontext-Funktions-Slots (`ui:entity-slot`, Säule 2):**
   - `ui:entity-slot` zu `permissions` hinzufügen, `entitySlots: [{ id, targetEntityType: 'event', label, region: 'sidebar' | 'tab' | 'badge' | 'header-action' | 'panel' }]` in `plugin.json` deklarieren und `EntitySlot` an `definierePlugin(...)` übergeben.
3. **Einstellungs-Panels (`SettingsPanel`):**
   - `ui:account-panel`, `ui:space-panel` oder `ui:system-panel` anfordern, `navigation.settingsPanels` (`target: 'account' | 'space' | 'system'`) pflegen und `SettingsPanel` exportieren.
4. **Headless- / Theme-Plugins:**
   - `navigation: { surface: 'headless', scopes: ['global'] }`, `permissions: ['theme:presets']`, statische `themes` in `plugin.json` und/oder `listThemePresets` im Backend.
5. **Neues Repository einrichten:**
   - `id`, `name`, `kurzbeschreibung`, `catalogCategory`, `navigation`, `repositoryUrl` in `plugin.json` anpassen.
   - `DOC_SLUG` in `.github/workflows/sync-docs.yml` auf die neue `id` setzen und das GitHub-Secret `DOCS_SYNC_TOKEN` (Fine-grained PAT auf `moritztw/SidelineOS`, `Contents: Read and write`) hinterlegen.

---

## 6. Migrations-Checkliste: SDK v2.0 → SDK v3.0

Für bestehende Plugins auf Basis früherer Template-Versionen (SDK `v2.0`):

1. **Manifest (`plugin.json`):**
   - `sdkVersion: "3.0"`, `minCoreVersion: "0.3.0"`, Pflichtfeld `catalogCategory` ergänzen.
   - Bei `navigation.surface === "app"`: Pflichtfeld `navigation.section` setzen.
   - `scopes`: `'club'` / `'team'` entfernen und durch `'space'` (und optional `'user'`) ersetzen.
   - `settingsPanels[].target`: `'club'` → `'space'`; Rollenfilter `requiredClubRoles`/`requiredTeamRoles` → `requiredRoles?: SpaceRolle[]`.
   - Permissions: `storage:team-rw` / `storage:club-rw` → `storage:space-rw`; `ui:club-panel` → `ui:space-panel`.
2. **`package.json` & `src/sdk.d.ts`:**
   - `@sidelineos/plugin-sdk` aus `dependencies`/`peerDependencies` entfernen (falls vorhanden) und `src/sdk.d.ts` aus diesem Template übernehmen.
3. **Frontend & Backend:**
   - `ctx.club`, `ctx.team`, `ctx.clubRolle`, `ctx.effektiveTeamRolle`, `ctx.userGroups` → `ctx.space`, `ctx.spaceBreadcrumbs`, `ctx.effectiveRole`, `ctx.userTags`, `ctx.memberSpaces`, `ctx.lockInfo`.
   - API-Pfade `/api/v2/plugins/:id/teams/:teamId/*` & `/clubs/:clubId/*` → `/api/v3/plugins/:id/spaces/:spaceId/*` & `/me/*`.
   - `ctx.isReadOnly` deckt nun `ARCHIVED` (`409`), `LOCKED` (`423`) und `GUEST` ab.
   - Datenbank-Migrationen: Bestehende `club.id` und `team.id` bleiben in Core v0.3.0 1:1 als `space.id` gültig; Spalten mit einer Expand-and-Contract-Migration auf `scope_type IN ('user', 'space')` / `scope_id` vereinheitlichen.
4. **Docs-as-Code übernehmen:**
   - Exakt 4 Sektionen unter `docs/` (`01-ueberblick.md` bis `04-entwicklung.md`) mit Frontmatter, `docs/assets/sidelineos-logo.svg`, vereinheitlichte `README.md` und `.github/workflows/sync-docs.yml` anlegen.
