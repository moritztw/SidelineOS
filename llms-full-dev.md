# SidelineOS – Entwicklungsdokumentation (Plugins)

_Automatisch generiert am 2026-12-21 08:49 UTC_

---

# Plugin: attendance
_Quelle: `content/attendance/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Architektur, PostgreSQL-Schema, SDK-v3-API, Calendar-Entity-Slots, pdfme-Feldmapping, globale Suche, Metriken und Build-Vertrag."
section: entwicklung
order: 40
pluginId: "attendance"
category: "organisation"
audience:
  - developer
---

# Entwicklung – SidelineOS-attendance (SDK v3.0)

## 1. Lokales Setup & Skripte

```bash
npm install
npm run lint     # TypeScript Typprüfung (tsc --noEmit)
npm test         # Domain-, Server- und Bundle-Vertragstests
npm run build    # Erzeugt dist/client.js, dist/client.css und dist/server.js
npm run pack:plugin # Erzeugt build-release/attendance.tar.gz + .sha256
```

Für die lokale Vorschau der gebauten Bundle-Artefakte läuft der Dev-Server auf Port `3000`:

```bash
npm run dev
```

## 2. Architektur & Verzeichnisstruktur

```text
├── plugin.json                        # SDK v3.0 Manifest (scopes, entities-Presets, entitySlots mit region, settingsPanels)
├── migrations/
│   ├── 001_init.sql                   # Basis-Tabellen
│   ├── 002_sdk_v2.sql                 # Gruppen, Saisons, Roster-Cache
│   └── 003_sdk_v3_unified_spaces.sql  # Unified Spaces (space_id), entity_uri & mod_attendance_event_links
├── src/
│   ├── client.tsx                     # definierePlugin (HauptAnsicht, EntityEmbed, EntitySlot, SettingsPanel)
│   ├── server.ts                      # SidelineBackendPlugin (Migrations, handleRequest, searchEntities, listPickableEntities, resolveEntities)
│   ├── types.ts                       # Gemeinsame Domänentypen & URI-Helfer
│   ├── api/
│   │   ├── attendanceApi.ts           # SDK v3 API-Client inkl. 25ms-Coalescing-Batcher für Badges
│   │   ├── calendarApi.ts             # Lose gekoppelter Calendar-Adapter (/api/v3/plugins/calendar/...)
│   │   └── pdfmeApi.ts                # Lose gekoppelter pdfme-Adapter (Option A Direkt-PDF & Option C Handoff)
│   ├── components/                    # Isolierte React-UI (.sl-attendance-scope, ausschließlich sl-*-Tokens)
│   └── services/                      # Pure Domain-Logik (cutoff, targeting, stats, reminders, routing, i18n)
├── scripts/
│   ├── build.mjs                      # esbuild + Tailwind v4 Scoped-CSS-Build (6 Core-Externals)
│   ├── pack.mjs                       # USTAR .tar.gz + SHA-256 Release-Packer
│   └── dev.mjs                        # Status- & Artefakt-Dev-Server (Port 3000)
└── tests/                             # Automatisierte Domain-, Backend- und Build-Vertragstests
```

## 3. Datenbank-Schema (`plugin_attendance`)

Das Plugin greift niemals direkt auf `core.*` oder fremde Plugin-Schemas (wie `plugin_calendar.*`) zu.

Zentrale Tabellen nach Migration `003_sdk_v3_unified_spaces.sql`:

| Tabelle | Schlüssel / Zweck |
|---|---|
| `mod_attendance_event_links` | Primäre Verknüpfungstabelle je `(space_id, event_id)` mit `entity_uri = 'sideline://calendar/event/<id>'`, Termin-Metadaten-Snapshot, `season`, Zielgruppen-Kriterien (`target_*`), `cutoff_minutes_override` und `invited_user_uuids`. |
| `mod_attendance_responses` | Rückmeldungen je `(space_id, event_id, user_uuid)` inkl. `entity_uri`, `status`, `comment`, `source` (`MANUAL` / `LONG_TERM_ABSENCE`), `manual_override`. |
| `mod_attendance_checkins` | Soll-/Ist-Check-Ins je `(space_id, event_id, user_uuid)` inkl. `entity_uri`, `actual_status`, `checked_by`. |
| `mod_attendance_absences` | Langzeitabwesenheiten je `space_id` (`starts_on`, `ends_on`, `reason_type`). |
| `mod_attendance_team_settings` | Space-Einstellungen (`space_id`, `non_invited_visibility`, `response_visibility`, `default_cutoff_minutes`, `live_checkin_enabled`, `reminder_hours_before`). |
| `mod_attendance_user_settings` | Persönliche Benachrichtigungspräferenzen. |
| `mod_attendance_groups` / `mod_attendance_seasons` / `mod_attendance_roster_cache` | Zielgruppen, Saisons und lokaler Kader-Cache je `space_id`. |

## 4. API-Endpunkte (SDK v3.0)

### User-Scope (`/api/v3/plugins/attendance/me/*`)

| Methode | Pfad | Beschreibung |
|---|---|---|
| `GET` | `/me/overview` | Aggregiert anstehende Termine & Abwesenheiten über `ctx.memberSpaces`. |
| `POST` | `/me/sync-events` | Synchronisiert Calendar-Snapshots in die verknüpften Spaces des Nutzers. |
| `GET` / `PUT` | `/settings` / `/settings/user` | Liest/speichert persönliche Benachrichtigungseinstellungen. |
| `POST` | `/metrics/pdfme-export` | Meldet einen abgeschlossenen `pdfme`-Export an `ctx.metrics`. |

### Space-Scope (`/api/v3/plugins/attendance/spaces/:spaceId/*`)

| Methode | Pfad | Beschreibung |
|---|---|---|
| `GET` | `/bootstrap` | Lädt Settings, Events, Abwesenheiten, Roster, Gruppen und Saisons des Spaces. |
| `POST` | `/events/sync` | Synchronisiert Calendar-Snapshots (`CalendarEventSnapshot[]`) nach `mod_attendance_event_links`. |
| `POST` | `/entities/summary` | Read-only Batch-Endpunkt für `calendar.event.card.badges` (verhindert N+1-Queries). |
| `POST` | `/entities/:eventId/ensure` | Legt fehlenden Event-Link aus `entityMeta` idempotent an und liefert `EventDetailView`. |
| `GET` | `/entities/:eventId` | Liefert Detailansicht inkl. Teilnehmerstatus, Check-Ins und Berechtigungsprüfung. |
| `PATCH` | `/entities/:eventId/rules` | Aktualisiert Zielgruppen-Kriterien und `cutoffMinutesOverride` (nur `SPACE_ADMIN` / `STAFF`). |
| `PUT` | `/entities/:eventId/rsvp` | Speichert eigene Rückmeldung oder Staff-Override inkl. Fristprüfung. |
| `PUT` | `/entities/:eventId/checkins` | Speichert Live-Check-In-Status (nur `SPACE_ADMIN` / `STAFF`). |
| `POST` / `DELETE` | `/absences`, `/absences/:id` | Verwaltet Langzeitabwesenheiten inkl. automatischer Absage betroffener Termine. |
| `GET` | `/stats`, `/stats/export` | Berechnet Saison-Statistiken und CSV-Export. |
| `GET` / `PUT` | `/settings`, `/settings/user` | Liest/aktualisiert Space- und Nutzer-Einstellungen. |
| `POST` / `DELETE` | `/groups`, `/groups/:slug` | Verwaltet sportart-agnostische Zielgruppen. |
| `POST` / `PUT` | `/seasons`, `/seasons/:key/activate` | Verwaltet Saisons. |
| `POST` | `/roster-sync`, `/reminders/dispatch` | Aktualisiert Kader-Cache / versendet fällige Erinnerungen. |

## 5. Cross-Plugin-Schnittstellen & SDK-Hooks (2-Säulen-Entity-System)

### Säule 1: Dynamische Presets & Universal-Embeds (`ui:entity-embed`)

`plugin.json` deklariert zwei dynamische Presets unter `manifest.entities[]` (ohne Legacy-`widgets[]`, duplikatfrei für Mein Bereich, Space-Hub & Mobile):

- **`sideline://attendance/preset/open-rsvps`** (`scopes: ["user", "space"]`, `defaultPinned: true`, `allowedSubjectModes: ["viewer"]`): Persönliche offene Rückmeldungen mit 1-Klick-Zu-/Absage (`card` & `embed`). `resolveEntities` verweigert fremde Bezugskontexte strikt mit `FORBIDDEN`.
- **`sideline://attendance/preset/next-event-status`** (`scopes: ["space"]`, `defaultPinned: false`, `allowedSubjectModes: ["space"]`): Aggregierte Zusagen, Unsicherheiten, Absagen und offene Rückmeldungen des nächsten Bereichstermins (keine personenbezogenen Einzelstatus, sicher auch bei `responseVisibility: "STAFF_ONLY"`).

Backend-Hooks auf `SidelineBackendPlugin`:
- **`listPickableEntities(params, ctx)`:** Liefert die im aktiven Scope zulässigen Presets für den Core-Entity-Picker (`GET /api/v3/entities/pick`).
- **`resolveEntities(params, ctx)`:** Batch-Auflösung (max. 50 URIs) inkl. Mobile-ready `summaryFields` und strikten Bezugskontext-Prüfungen (`POST /api/v3/entities/resolve`).

### Säule 2: Calendar Entity-Slots (`SidelineOS-calendar`, `ui:entity-slot`)

- **`calendar.event.detail.sidebar`** (`region: "sidebar"`, `placement: "card"`): Dockt im Kalender-Termindetail an `sideline://calendar/event/:id` an und bietet 4-Status-RSVP, Kommentar, Teilnehmerliste, Staff-Regel-Editor, Live-Check-In und `pdfme`-Export.
- **`calendar.event.card.badges`** (`region: "badge"`, `placement: "card"`): Zeigt den kompakten Status-Indikator und Zusagen-Zähler horizontal in Kalender-Kacheln. Der Client bündelt parallele Badge-Aufrufe innerhalb eines **25-ms-Fensters** in genau einen `POST /entities/summary`-Request (kein N+1).

### pdfme Export-API (`SidelineOS-pdfme`)

`src/api/pdfmeApi.ts` ruft die offizielle Export-API `/api/v3/plugins/pdfme/spaces/:spaceId/export` auf:
- Vorlagen-Discovery: `GET .../templates?module=attendance` (bei `404`/`403` wird die Export-UI ausgeblendet).
- **Option A (Direkt-PDF):** `POST .../templates/:id/render`
- **Option C (Handoff):** `POST .../handoffs` mit `sourceModule: "attendance"` und Weiterleitung zu `/spaces/:spaceId/modules/pdfme?handoff=...`

Standardisierte **1:1-Feldnamen** in `inputs[0]`:

- **Termin-/Check-In-Liste (`buildEventPdfmeInputs`):** `spaceName`, `eventTitle`, `eventDate`, `eventTime`, `eventLocation`, `eventCategory`, `invitedCount`, `acceptedCount`, `inactiveCount`, `maybeCount`, `declinedCount`, `openCount`, `checkedInCount`, `generatedDate`, `attendeesTable` (`string[][]`: `[Name, Position/Tags, Rückmeldung, Kommentar, Check-In]`).
- **Saison-Statistikbericht (`buildSeasonStatsPdfmeInputs`):** `spaceName`, `seasonLabel`, `generatedDate`, `totalEvents`, `totalMembers`, `averageAttendanceRate`, `memberStatsTable` (`string[][]`: `[Name, Position/Tags, Eingeladen, Anwesend, Inaktiv, Abwesend, Quote, Check-In]`).

### Globale Suche (`searchEntities`) & Metriken (`ctx.metrics`)

- **`searchEntities(query, ctx)`:** Durchsucht verknüpfte Termine (`mod_attendance_event_links`) innerhalb des aktiven Spaces bzw. aller `ctx.memberSpaces` (max. 10 Treffer, URI `sideline://calendar/event/<id>`).
- **`ctx.metrics.increment(...)`:** Zählt `attendance.rsvp_submitted`, `attendance.checkin_recorded`, `attendance.absence_created` und `attendance.pdfme_exported`.

## 6. Build-Vertrag (6 Core-Externals & CSS-Isolation)

- **`scripts/build.mjs`** markiert exakt die 6 Core-ImportMap-Module als `external`:
  `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, `lucide-react`, `@sidelineos/plugin-sdk`.
- Sämtliche Styles werden mit Tailwind v4 strikt unter `.sl-attendance-scope` gekapselt und verwenden ausschließlich semantische Core-Design-Tokens (`--sl-*` / `sl-*`).


---

# Plugin: calendar
_Quelle: `content/calendar/docs/04-entwicklung.md`_

---
title: "Entwicklung – SidelineOS Kalender"
description: "Architektur, Build-Pipeline (6 Core-Externals, CSS-Isolation), Datenbank-Migrationen, API-Routen und Entity-Slots für Entwickler."
section: entwicklung
order: 40
pluginId: "calendar"
category: "organisation"
audience:
  - developer
---

# Entwicklung – SidelineOS Kalender

## Repository- & Paketstruktur

```text
SidelineOS-calendar/
├── LICENSE                        # GNU AGPLv3
├── plugin.json                    # Single Source of Truth (SDK v3.0)
├── dist/
│   ├── client.js                  # ESM-Bundle (6 Core-Externals)
│   ├── client.css                 # Isolierte .sl-p-calendar-* Klassen
│   └── server.js                  # Backend-ESM-Bundle (backendPlugin & default)
├── migrations/
│   ├── 001_init_plugin_calendar.sql
│   ├── 002_ical_single_feed_per_scope.sql
│   └── 003_series_materialized_flag.sql
├── scripts/
│   └── build-plugin.mjs
└── src/
    ├── client.tsx                 # Frontend-Entrypoint (HauptAnsicht & EntityEmbed)
    ├── client.css                 # Plugin-lokale Layout-Klassen ohne globale Resets
    ├── server.ts                  # Backend-Entrypoint (CRUD, iCal, listPickableEntities, resolveEntities)
    └── plugin/                    # Domain, Repository, RRULE, iCal & UI-Komponenten
```

## Build-Vertrag (SDK v3.0)

`npm run build` erzeugt sowohl die offiziellen SidelineOS-Plugin-Bundles als auch die lokale Vorschau:

1. **`dist/client.js` (ESM):** Externalisiert zwingend alle **6 Core-ImportMap-Pakete** (`react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, `lucide-react`, `@sidelineos/plugin-sdk`). Es wird kein React und kein `lucide-react` mitgebündelt.
2. **`dist/client.css`:** Enthält ausschließlich mit `.sl-p-calendar-*` gepräfixte Spezial-Layoutklassen. **Kein** `@import "tailwindcss";` und keinerlei globale Element-Resets, damit die Core-Navigation und Theme Engine 2.0 unberührt bleiben.
3. **`dist/server.js` (ESM):** Gebündelt für Node 22 (`"type": "module"`), exportiert `backendPlugin` und `default` via `definiereBackendPlugin`.

## API-Routen, Entity-System & Kontext-Slots

- **Authentifizierte Routen** unter `/api/v3/plugins/calendar/*`:
  - `GET /events`, `POST /events` (materialisiert Serien automatisch in eigenständige Einzeltermine mit eigener ID & URI)
  - `GET /events/:id`, `PATCH /events/:id` (`applyToSeries: "single" | "future" | "all"`), `DELETE /events/:id?scope=single|future|all`, `POST /events/:id/cancel` (`applyToSeries`)
  - `GET /events/:id/export.ics`, `GET /export.ics`
  - `POST /events/:id/grants`, `DELETE /events/:id/grants`
  - `GET /feed`, `POST /feed/rotate` (ein persistenter iCal-Abo-Link pro Instanz)
- **Öffentliche Route** unter `/api/v3/public/plugins/calendar/ical/:token.ics` (rein lesend, `GET`/`HEAD`).
- **Säule 1 – Entity-, Preset- & Embed-System (`manifest.entities[]`, `ui:entity-embed`):**
  - **Item `event`** (`sideline://calendar/event/:id`): `modes: ["chip", "card", "embed"]`, `pickerEnabled: true`, `pinnableToHome: true`, `quickCreate: { label: "Neuen Termin erstellen", routeSegment: "new" }`.
  - **Preset `upcoming-events`** (`sideline://calendar/preset/upcoming-events`): `modes: ["card", "embed"]`, `defaultPinned: true`, `defaultSpan: "half"`, `allowedSubjectModes: ["space", "viewer", "pin_creator", "member"]`, `defaultSubjectMode: "space"`.
  - **Backend-Hooks:** `listPickableEntities(params, ctx)` und `resolveEntities(params, ctx)` mit strikter `ctx.user`-Leserechtsprüfung (kein Metadaten-Leak bei `FORBIDDEN`) und Mobile-tauglichen `summaryFields`.
  - **Frontend:** `EntityEmbed` (`src/plugin/ui/CalendarEntityEmbed.tsx`) sowie `ctx.renderEntityAttachments({ sourceUri, spaceId, title: 'Anhänge', addButtonLabel: 'Anhang hinzufügen', allowedKinds: ['item'], editable })` in der Termin-Detailansicht.
- **Säule 2 – Kontext-Slots (`ctx.renderEntitySlots`, `entityType: "event"`):**
  - `region: "header-action"` (Aktionsleiste im Termin-Header)
  - `region: "badge"` (Agenda-Zeilen & Termin-Meta-Zeile, z. B. Anwesenheits-Badge)
  - `region: "sidebar"` (Kontext-Seitenleiste im Detail, z. B. Zu-/Absage)
  - `region: "panel"` (zusätzliche Detail-Karten)
  - `region: "tab"` (Core-Tab-Leiste unterhalb der Termindetails)

## Lokale Entwicklung & Prüfung

```bash
npm install
npm run lint
npm run build
```

Die Post-Build-Prüfung in `scripts/build-plugin.mjs` verifiziert automatisch die externen Importe in `dist/client.js`, die CSS-Isolation in `dist/client.css` sowie das Vorhandensein von `dist/server.js`, `plugin.json` und `LICENSE`.


---

# Plugin: channel-smtp
_Quelle: `content/channel-smtp/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Lokales Setup, Architektur, Datenbankschema, SDK-v3.0-Vertrag, API-Endpunkte und Release-Pipeline von SidelineOS-channel-smtp."
section: entwicklung
order: 40
pluginId: "channel-smtp"
category: "core"
audience:
  - developer
---

# Entwicklung – `SidelineOS-channel-smtp` (SDK v3.0)

Dieses Dokument beschreibt die technische Architektur, das Datenbankschema, die SDK-v3.0-Schnittstellen sowie Build-, Test- und Release-Workflows des Plugins `channel-smtp`.

## 1. Lokales Setup & Skripte

```bash
npm install
npm run dev          # Lokale System-Admin-Workbench inkl. Simulator (Port 3000)
npm run lint         # TypeScript-Prüfung (tsc --noEmit)
npm test             # Plugin-Build + vollständige Node.js-Testsuite
npm run build        # Baut Preview-App + dist/client.js, dist/client.css, dist/server.js
npm run pack:plugin  # Erzeugt build-release/channel-smtp.tar.gz + .sha256 + plugin.json
```

## 2. Architektur & Verzeichnisstruktur

```text
├── plugin.json                              # SDK v3.0 Manifest (id: channel-smtp, catalogCategory: core)
├── migrations/
│   ├── 001_channel_smtp_schema.sql          # Tabellen smtp_config & smtp_delivery_log
│   └── 002_channel_smtp_v3_space_log.sql    # Verlustfreie Erweiterung um space_id
├── scripts/
│   ├── build.mjs                            # esbuild (6 Core-Externals) + gescopetes Tailwind v4 CSS
│   └── pack.mjs                             # Deterministischer USTAR .tar.gz-Packer inkl. SHA-256
├── src/
│   ├── client.tsx                           # Frontend-Entry (SettingsPanel)
│   ├── server.ts                            # Backend-Entry (deliverNotification & handleRequest)
│   ├── manifest.ts                          # Typisiertes Manifest aus plugin.json
│   ├── sdk.d.ts                             # @sidelineos/plugin-sdk v3.0 Typdeklarationen
│   ├── components/SmtpSettingsPanel.tsx     # Admin-Panel für /admin/system/smtp
│   ├── i18n/woerterbuch.ts                  # Zweisprachiges UI-Wörterbuch (de / en)
│   ├── services/
│   │   ├── apiClient.ts                     # Typisierter apiFetch-Client
│   │   ├── crypto.ts                        # AES-256-GCM + HKDF-SHA256 Passwortverschlüsselung
│   │   ├── mailTemplates.ts                 # Lokalisierte Plaintext-Templates (DE/EN) + spaceId
│   │   ├── smtpService.ts                   # Nodemailer-Transport, Verify, Test & Dispatch
│   │   └── validation.ts                    # Strikte Eingabe-, Host-, Port- & Header-Validierung
│   └── dev/                                 # Standalone-Preview-Workbench & SDK-Shim
└── tests/plugin.test.mjs                    # Automatisierte Vertrags-, Sicherheits- & Paket-Tests
```

## 3. Datenbankschema (`plugin_channel_smtp`)

- **`smtp_config`:** Singleton-Tabelle (`id = 1 CHECK (id = 1)`) mit `enabled`, `host`, `port`, `secure`, `username`, `password_enc` (AES-256-GCM-Umschlag `v1:<iv>:<tag>:<ciphertext>`), `from_name`, `from_email`, `updated_at`.
- **`smtp_delivery_log`:** Protokoll für `notification`, `test` und `verify` mit `event_type`, `space_id` (Migration `002`), `recipient_summary`, `recipient_count`, `delivered_count`, `status`, `smtp_code`, `message`, `latency_ms` und `created_at`.

## 4. API-Endpunkte & SDK-v3.0-Hooks

### Ausgehender Notification-Channel (`notifications:channel`)
- **`notificationChannels`:** `[{ id: 'email', label: 'E-Mail (SMTP)', description: '...' }]`
- **`deliverNotification(event, { db })`:** Verarbeitet `NotificationDispatchEvent` (SDK v3.0 inkl. optionalem `event.spaceId`), überspringt ungültige Adressen, setzt `X-SidelineOS-Plugin`, `X-SidelineOS-Event` und bei vorhandenem Space `X-SidelineOS-Space`, und protokolliert den Versand in `smtp_delivery_log`.

### System-API (`/api/v3/plugins/channel-smtp/system/*`)
Alle Endpunkte prüfen `req.scope === 'system'` und `ctx.user.istSysadmin` (sonst `403 SYSADMIN_REQUIRED`). Schreibende Anfragen respektieren `ctx.isReadOnly` (`409 READ_ONLY` bzw. `423 SPACE_LOCKED` inkl. `lockOwnerNode` / `lockExpiresAt`).

| Methode | Pfad | Beschreibung |
|---|---|---|
| `GET` | `/config` | Liefert die öffentliche SMTP-Konfiguration (ohne Passwort, nur `hasPassword` & `encryptionKeySource`). |
| `PUT` / `PATCH` | `/config` | Validiert & speichert die Konfiguration; verschlüsselt neue Passwörter oder löscht sie bei `clearPassword: true`. |
| `POST` | `/verify` | Führt `transporter.verify()` gegen den gespeicherten SMTP-Server aus (`200` bei Erfolg, `502` bei SMTP-Fehler). |
| `POST` | `/test` | Sendet eine Test-E-Mail an `ctx.user.email` mit detailliertem SMTP-Antwortcode und Latenz (`200` / `502`). |
| `GET` | `/logs?limit=20` | Liefert die jüngsten Einträge aus `smtp_delivery_log`. |

## 5. Build-Vertrag, CSS-Isolation & Workflows

- **6 verbindliche Core-Externals (`scripts/build.mjs`):** `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, `lucide-react`, `@sidelineos/plugin-sdk`.
- **Zero-Runtime-SDK im Server-Bundle:** `src/server.ts` nutzt ausschließlich `import type` für `@sidelineos/plugin-sdk`, sodass `dist/server.js` direkt in Node.js 22 im Core-Runtime-Loader ohne zusätzliche `node_modules` läuft.
- **CSS-Zero-Leak:** Sämtliche Styles in `dist/client.css` sind strikt unter `.sideline-channel-smtp-root` gekapselt und nutzen ausschließlich semantische Core-Design-Tokens (`--sl-*` / `sl-*`).
- **Release-Workflow (`.github/workflows/release.yml`):** Baut bei Tag-Push (`v*`), führt `lint` und `test` aus und veröffentlicht `channel-smtp.tar.gz`, `channel-smtp.tar.gz.sha256` und `plugin.json`.
- **Docs-as-Code-Sync (`.github/workflows/sync-docs.yml`):** Spiegelt `README.md`, `docs/**` und eine generierte `meta.json` automatisch via `DOCS_SYNC_TOKEN` nach `moritztw/SidelineOS/content/channel-smtp/`.


---

# Plugin: core
_Quelle: `content/core/docs/04-entwicklung.md`_

---
title: "Entwicklung & SDK v3.0"
description: "Architektur, lokales Setup, @sidelineos/plugin-sdk v3.0 Referenz, Gateway-Vertrag, UI-Richtlinien und Docs-as-Code-Standard."
section: entwicklung
order: 10
pluginId: "core"
category: "core"
audience:
  - developer
---

# Entwicklung & `@sidelineos/plugin-sdk` v3.0

Diese Referenz beschreibt die Architektur von **SidelineOS Core (`v0.3.0`)** und den verbindlichen Vertrag für alle offiziellen und Community-Plugins auf Basis von **`@sidelineos/plugin-sdk` v3.0**.

---

## 1. Lokales Entwickler-Setup

```bash
npm install
cp .env.example .env
npm run seed:dev   # Optional: lokale Testdaten (Spaces & Nutzer)
npm run dev        # Express + Vite Middleware auf http://localhost:3000
```

### Qualitätssicherung & Builds

```bash
npm run lint       # TypeScript-Typprüfung (tsc --noEmit)
npm test           # Unit- & Integrations-Tests (node:test mit PGlite)
npm run build      # Frontend-Produktions-Build (Vite)
npm run build:sdk  # @sidelineos/plugin-sdk v3.0 bauen (packages/plugin-sdk/)
```

---

## 2. Micro-Kernel-Architektur

SidelineOS Core trennt strikt zwischen dem sportart- und fachneutralen Kern und austauschbaren Plugins:

- **Datenbank-Isolation:** Der Core verwaltet das Schema `core.*` (`users`, `sessions`, `spaces`, `space_memberships`, `invitations`, `scope_modules`, `resource_grants`, `notifications`, `installed_plugins`, `system_settings`, `analytics_*`). Jedes Plugin mit `db:plugin-schema` erhält exklusiv ein eigenes isoliertes Schema **`plugin_<slug>`** (`search_path` erzwungen, kein direkter SQL-Zugriff auf `core.*`).
- **Gateway `/api/v3/`:**
  - `/api/v3/plugins/:pluginId/me/*` – Persönlicher Scope (`activeScope.type = 'user'`, inkl. `ctx.memberSpaces`)
  - `/api/v3/plugins/:pluginId/spaces/:spaceId/*` – Space-Scope (`activeScope.type = 'space'`), prüft Mitgliedschaft, Modul-Freischaltung (inkl. Vorfahren-Space-Aktivierung) und erzwingt Schreibschutz bei `ARCHIVED` (`409 SPACE_ARCHIVED`) sowie `LOCKED` (`423 SPACE_LOCKED`)
  - `/api/v3/plugins/:pluginId/system/*` – Sysadmin-Scope
  - `/api/v3/public/plugins/:pluginId/*` – Öffentliche Share- & Profilrouten (`public:routes` / `share:public-links`)
  - `/api/v3/guest/plugins/:pluginId/:token/*` – Ablenkungsfreie Token-Gastzugriffe (`guestRoute.enabled: true`)
- **Zero Hardcoded Plugin IDs im Core:** Der Core importiert oder referenziert keinerlei fachliche Plugin-IDs. Sidebar-Sektionen, Starter-Vorlagen (`/api/v3/spaces/starter-templates`), Widgets, Entity-Slots und globale Suche werden vollständig dynamisch aus Plugin-Manifesten und SDK-Hooks aufgelöst.

---

## 3. Plugin-Manifest (`@sidelineos/plugin-sdk` v3.0)

Jedes Plugin exportiert ein typisiertes Manifest (`sdkVersion: '3.0'`, `minCoreVersion: '0.3.0'`):

```ts
import type { PluginManifest } from '@sidelineos/plugin-sdk';

export const manifest: PluginManifest = {
  id: 'mein-modul',
  name: 'Mein Modul',
  kurzbeschreibung: 'Prägnante Beschreibung ohne Plugin-Jargon.',
  version: '1.0.0',
  sdkVersion: '3.0',
  minCoreVersion: '0.3.0',
  catalogCategory: 'organisation', // core | dev | tactics | creation | organisation | community | data
  icon: 'calendar',
  permissions: [
    'db:plugin-schema',
    'storage:space-rw',
    'grants:manage',
    'metrics:emit',
    'ui:home-widget',
  ],
  navigation: {
    surface: 'app', // app | headless | system
    scopes: ['user', 'space'], // user | space | global
    section: 'organisation', // Pflicht für surface === 'app'
    order: 20,
    layout: 'standard', // standard | wide (klappt Desktop-Sidebar optional ein)
    sidebarGroups: [
      {
        id: 'main',
        label: 'Ansichten',
        items: [
          { id: 'overview', label: 'Übersicht', routeSegment: '' },
          { id: 'archive', label: 'Archiv', routeSegment: 'archive', requiredRoles: ['STAFF', 'SPACE_ADMIN'] },
        ],
      },
    ],
  },
};
```

### Verbindliche Dual-Taxonomie

- **`catalogCategory`** (Store, zentraler Katalog `moritztw/SidelineOS`, Dokumentation): `core` | `dev` | `tactics` | `creation` | `organisation` | `community` | `data`.
- **`navigation.section`** (Endnutzer-Sidebar Zone 2B, Pflicht für `surface: 'app'`): `overview` | `organisation` | `tactics` | `creation` | `members` | `community` | `tools`.
- Maximal **3 `sidebarGroups`** pro Plugin (vom Manifest-Validator strikt erzwungen).

---

## 4. Zentrale Backend- & Frontend-Hooks (SDK v3.0)

### Backend (`definiereBackendPlugin`)

| Scope / Hook | Voraussetzung | Zweck |
| :--- | :--- | :--- |
| `ctx.db` | `db:plugin-schema` | Parametrisierte Queries im eigenen Schema `plugin_<slug>` |
| `ctx.storage` | `storage:user-rw` / `storage:space-rw` | Presigned Uploads/Downloads inkl. Space-Pool-Quota & Legacy-Pfad-Auflösung |
| `ctx.grants` | `grants:manage` | `grant`, `revoke`, `listForResource`, `listAccessibleForCurrentUser`, `canCurrentUserAccess` (`user:`, `space:`, `space-role:`) |
| `ctx.metrics` | `metrics:emit` | `increment(metricKey, amount?)` für DSGVO-konforme Tages-Rollups |
| `ctx.notifications` | `notifications:send` | In-App-Benachrichtigungen + externe `notifications:channel`-Plugins |
| `ctx.space`, `ctx.memberSpaces`, `ctx.effectiveRole`, `ctx.userTags`, `ctx.isReadOnly` | Immer im Kontext | Aktiver Space, alle eigenen Spaces (für `/me`-Aggregation), effektive Rolle & Lesemodus |
| `searchEntities(query, ctx)` | Optionaler Hook | Globale `⌘K`-Suche (paralleler Fan-Out, 800 ms Timeout, max. 10 Treffer) |
| `listThemePresets(ctx)` | `theme:presets` | Dynamische Theme-Presets aus der Plugin-DB (1.500 ms Timeout, Fallback auf `manifest.themes`) |
| `handleGuestRequest(req, ctx)` | `guestRoute.enabled` | Token-basierte Gast-API unter `/api/v3/guest/plugins/:id/:token/*` |

### Frontend (`SidelinePlugin`)

- **`HauptAnsicht`:** Rendert in Zone 3 (`ctx.activeView`, `ctx.navigateToView`, `ctx.navigateToUri`, `ctx.renderEntitySlots`).
- **`HomeWidget` (`ui:home-widget`):** Einbettung auf der Startseite (`/`, `/spaces/:spaceId`) – isoliert über ErrorBoundary.
- **`EntitySlot` (`ui:entity-slot`):** Klinkt sich generisch in Detailseiten anderer Plugins ein (z. B. `targetEntityType: 'event'` in `SidelineOS-calendar`).
- **`GuestAnsicht` (`guestRoute.enabled`):** Rendert in der ablenkungsfreien Gast-Shell (`/guest/:pluginId/:token/*`).
- **`SettingsPanel` (`ui:account-panel` / `ui:space-panel` / `ui:system-panel`):** Integriert sich nahtlos in die 3-teiligen Einstellungen.

---

## 5. UI- & Navigations-Richtlinien für Plugins

1. **Kein Plugin-Jargon in Endnutzer-Ansichten:** Nutzer arbeiten mit „Bereichen“ und fachlichen Begriffen (z. B. *Kalender*, *Playbooks*, *Videoanalyse*), nicht mit „Plugins“ oder „Erweiterungen“.
2. **Theme Engine 2.0 nutzen:** Verwende ausschließlich die semantischen Core-Klassen (`.sl-panel`, `.sl-card`, `.sl-input`, `.sl-btn-primary`, `.sl-btn-secondary`, `.sl-table`) und Tailwind-Utilities (`bg-sl-*`, `text-sl-*`, `border-sl-*`) – keine hartcodierten Farben oder globale CSS-Resets.
3. **Lesemodus respektieren:** Blende Schreibaktionen aus oder deaktiviere sie sauber, sobald `ctx.isReadOnly === true` (`ARCHIVED`, `LOCKED`, `GUEST`).
4. **Breite Arbeitsflächen:** Nutze `navigation.layout: 'wide'` (oder `defaultSidebarCollapsed: true`) für Videoplayer, Playbook-Canvas oder Tabellen-Editoren.

---

## 6. Weiterführende Entwickler-Dokumentation & Handshakes

- **[Theme Engine 2.0 – Entwickler-Referenz](04-entwicklung/theme-engine.md)**
- **[SDK-Migrationsleitfaden (v2.0 → v3.0)](04-entwicklung/sdk-v3-migration.md)**
- **Verbindliche Architektur- & AI-Handshakes** (im Core-Repository unter `docs/handshakes/`):
  - `docs/handshakes/new-plugin-sdk-v3-handshake.md` – Gesamt-Handshake & Abnahme-Checkliste für **neue SDK-v3.0-Plugins**
  - `docs/handshakes/entity-embed-system-handshake.md` – Verbindlicher Vertrag für das **2-Säulen-Entity-, Preset- & Embed-System** (Anhänge, Home-Pins, Bezugskontext, `stage`-Bühne & Dataset-Export)
  - `docs/handshakes/sdk-v3-specification.md` – Vollständige SDK-v3.0- & DB-Spezifikation
  - `docs/handshakes/sdk-v3-migration-handshake.md` – Checkliste & Copy-Paste-Prompt für Plugin-Migrationen
  - `docs/handshakes/sdk-v3-storage-ecosystem-handshake.md` – Storage-Ökosystem, Multi-Pool & 2-Ebenen-Migration
  - `docs/handshakes/calendar-entity-slots-handshake.md` – Architektur-Vertrag für `SidelineOS-calendar` & `ui:entity-slot`
  - `docs/handshakes/docs-as-code-standard.md` – 4-Sektionen-Doku-Standard & `.github/workflows/sync-docs.yml`


---

# Plugin: dev-git-tools
_Quelle: `content/dev-git-tools/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Lokales Setup, Architektur, Datenbankschema, System-API-Endpunkte, strikte SDK-v3.0-Validierung sowie Build- und Release-Prozess."
section: entwicklung
order: 40
pluginId: "dev-git-tools"
category: "dev"
audience:
  - developer
---

# Entwicklung – Dev Git-Build-Tools

Diese Dokumentation beschreibt die technische Architektur, die lokale Entwicklungsumgebung, das Datenmodell, die System-API sowie den Build- und Release-Workflow von `SidelineOS-dev-git-tools`.

## 1. Lokales Setup

Voraussetzungen: **Node.js `>= 20`**, **`npm`** und **`git`**.

```bash
npm install
npm run dev      # Interaktive Standalone-Vorschau (Core-Sandbox unter Port 3000)
npm run lint     # TypeScript-Typprüfung (tsc --noEmit)
npm test         # Baut dist/* und führt die Node-Test-Suite aus
npm run build    # Erzeugt dist/client.js, dist/client.css und dist/server.mjs
npm run pack:plugin # Erzeugt release-fertiges build-release/dev-git-tools.tar.gz
```

Die Standalone-Vorschau (`src/dev/PreviewApp.tsx` + `src/dev/inMemoryRuntime.ts`) simuliert die Core-System-Administration inklusive schaltbarem Security-Gate (`ALLOW_DEV_PLUGINS`, `dev:git-install`, `core:plugins-manage`) und simuliertem Build-Fehlerpfad.

## 2. Architektur & Verzeichnisstruktur

```text
├── plugin.json                        # SDK-v3.0-Plugin-Manifest (Single Source of Truth)
├── migrations/
│   └── 001_dev_git_tools_schema.sql   # PostgreSQL-Schema plugin_dev_git_tools
├── scripts/
│   ├── build.mjs                      # Dual-Build (Vite Frontend + esbuild Standalone-Server)
│   └── pack.mjs                       # Deterministischer USTAR-.tar.gz-Release-Packer
├── src/
│   ├── manifest.ts                    # Typisierte Manifest-Definition (SDK 3.0)
│   ├── client.tsx                     # Frontend-Einstiegspunkt (SettingsPanel)
│   ├── server.ts                      # Backend-Einstiegspunkt (ohne Runtime-SDK-Import!)
│   ├── components/
│   │   ├── DevGitToolsPanel.tsx       # System-Admin-UI unter /admin/system/dev-tools
│   │   └── BuildLogViewer.tsx         # Monospace-Log-Viewer mit Historie & Copy-Funktion
│   ├── services/
│   │   ├── gitSecurity.ts             # Security-Gate, SSRF-/URL-/Branch-Prüfung, Env-Isolation
│   │   ├── buildPipeline.ts           # Clone/Pull/Install/Build/Pack/Core-Reload-Pipeline
│   │   ├── tarPacker.ts               # Strikte SDK-v3.0-Validierung & In-Memory-USTAR-Packer
│   │   └── workspaceStore.ts          # PostgreSQL-Zugriffe für workspaces & build_runs
│   ├── dev/                           # Standalone-Sandbox & SDK-Shim für lokale Vorschau
│   └── types/devGit.ts                # Geteilte DTOs und Status-Typen
└── tests/
    └── plugin.test.mjs                # Integrations- & Sicherheits-Tests gegen dist/server.mjs
```

### Besonderheit des Server-Bundles (`dist/server.mjs`)

`SidelineOS-core` lädt `dist/server.mjs` dynamisch aus dem isolierten `PLUGIN_DATA_DIR` ohne Zugriff auf das Plugin-eigene `node_modules/`. Deshalb darf `src/server.ts` **keine Runtime-Imports** aus `@sidelineos/plugin-sdk` enthalten — ausschließlich `import type`. Alle Node-Builtins bleiben extern (`node:*`), der restliche Plugin-Code wird mit `esbuild` zu einer autarken ESM-Datei gebündelt.

## 3. Datenbankschema (`plugin_dev_git_tools`)

Definiert in `migrations/001_dev_git_tools_schema.sql` (unverändert kompatibel zwischen `0.2.x` und `0.3.0`):

- **`workspaces`**
  - `plugin_id TEXT PRIMARY KEY`
  - `repo_url`, `branch`, `workspace_dir`
  - `last_commit_hash`, `last_commit_subject`, `last_built_version`
  - `last_status` (`IDLE | RUNNING | SUCCESS | FAILED`), `last_build_log`, `last_error`, `last_duration_ms`, `last_built_at`
  - `created_by`, `created_at`, `updated_at`
- **`build_runs`**
  - `id BIGSERIAL PRIMARY KEY`
  - `plugin_id TEXT NOT NULL REFERENCES workspaces(plugin_id) ON DELETE CASCADE`
  - `action` (`CLONE_BUILD | PULL_REBUILD`), `branch`, `commit_hash`, `built_version`, `status`, `duration_ms`, `log_output`, `error_message`, `triggered_by`, `created_at`
  - Index `idx_dev_git_build_runs_plugin_created` auf `(plugin_id, created_at DESC)`

## 4. System-API-Endpunkte

Alle Endpunkte werden vom Core unter dem System-Scope-Präfix `/api/v3/plugins/dev-git-tools/system` bereitgestellt und über `handleRequest(req, ctx)` verarbeitet:

| Methode | Pfad | Zweck | Sicherheitsanforderung |
|---|---|---|---|
| `GET` | `/status` | Liefert aktuellen Security-Gate-Status (`allowDevPlugins`, Capabilities, `workspacesRoot`, `allowedHosts`). | Sysadmin |
| `GET` | `/workspaces` | Listet alle Dev-Workspaces inkl. angereichertem Live-Status aus `ctx.coreAdmin.plugins.listInstalled()`. | Sysadmin |
| `POST` | `/workspaces/clone` | Klont Repository (`repoUrl`, `branch`, optional `autoEnable`), validiert Manifest, baut, paketiert und installiert im Core. | Sysadmin + Security-Gate |
| `POST` | `/workspaces/:pluginId/rebuild` | Führt `git pull --ff-only` (optional neuer `branch`), Rebuild und atomaren Core-Hot-Reload aus. | Sysadmin + Security-Gate |
| `GET` | `/workspaces/:pluginId/runs` | Lädt die letzten Build-Läufe (`?limit=1..50`, Standard `15`). | Sysadmin |
| `DELETE` | `/workspaces/:pluginId` | Löscht Workspace-Verzeichnis auf dem Host sowie den DB-Eintrag samt Build-Historie. | Sysadmin + Security-Gate |

## 5. Strikte SDK-v3.0-Manifest-Validierung

`validateBuiltPluginManifest()` in `src/services/tarPacker.ts` prüft jedes geklonte `plugin.json` noch **vor** `npm install` sowie erneut vor der Archivierung:

- `id` gültige Plugin-ID (`^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$`)
- `name` und `version` nicht leer
- `sdkVersion === "3.0"` (sonst Abbruch mit `INCOMPATIBLE_SDK`)
- `catalogCategory` aus `core | dev | tactics | creation | organisation | community | data`
- `permissions` als Array ohne veraltete v2-Permissions (`storage:team-rw`, `storage:club-rw`, `ui:club-panel` werden mit Migrationshinweis abgewiesen)
- `navigation.surface` aus `app | headless | system`
- `navigation.scopes` ausschließlich aus `user | space | global` (kein `club` oder `team`)
- `navigation.section` verpflichtend für `surface: "app"` (`overview | organisation | tactics | creation | members | community | tools`)
- Maximal 3 `navigation.sidebarGroups`
- `navigation.settingsPanels[].target` ausschließlich aus `account | space | system`

## 6. Build-, Release- & Doku-Sync-Workflows

- **Release-Workflow (`.github/workflows/release.yml`):** Baut bei Tag-Push (`v*`) das deterministische Release-Archiv `dev-git-tools.tar.gz` inklusive SHA-256-Prüfsumme.
- **Docs-as-Code-Sync (`.github/workflows/sync-docs.yml`):** Spiegelt bei Änderungen an `docs/**`, `README.md`, `plugin.json` oder `package.json` auf `main` oder `dev` (sowie manuell via `workflow_dispatch`) die Dokumentation plus automatisch generierter `meta.json` per `rsync -a --delete` in `moritztw/SidelineOS` unter `content/dev-git-tools/`. Erfordert das Repository-Secret `DOCS_SYNC_TOKEN` mit `Contents: Read and write` auf `moritztw/SidelineOS`.


---

# Plugin: pdfme
_Quelle: `content/pdfme/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Architektur, lokales Setup, Datenbankschema, SDK-v3-Hooks, Endpunkte sowie Build-, Test- und Release-Prozess."
section: entwicklung
order: 10
pluginId: "pdfme"
category: "creation"
audience:
  - developer
---

# Entwicklung

## 1. Lokales Setup & Skripte

Voraussetzungen: **Node.js >= 20** und **npm**.

```bash
npm install
npm run dev           # Lokale Host-Vorschau (3-Ebenen-Space-Baum, Archiv/Lock, Export-Simulator)
npm run lint          # TypeScript-Prüfung (tsc --noEmit)
npm test              # Automatisierte Testsuite (node --test)
npm run build         # Produziert dist/client.js, dist/client.css & dist/server.js
npm run check:release # Vollständige Release-Prüfung inkl. build-release/pdfme.tar.gz + SHA-256
```

## 2. Verzeichnisstruktur

```text
├── plugin.json                        # SidelineOS Plugin-Manifest (SDK v3.0, Version 0.3.0)
├── migrations/                        # PostgreSQL-Migrationen 001..004 (Schema plugin_pdfme)
├── src/
│   ├── sdk.d.ts                       # Lokale @sidelineos/plugin-sdk v3.0 Typdefinitionen
│   ├── server.ts                      # Backend-Plugin (Router, Migrationen, searchEntities, Metrics)
│   ├── client.tsx                     # Client-Entrypoint (HauptAnsicht + SettingsPanel)
│   ├── shared/
│   │   ├── pdfmePlugins.ts            # Alle 19 @pdfme/schemas v6.2.8 Plugins, Formate, Theme, Metadaten
│   │   ├── pdfImport.ts               # PDF basePdf + AcroForm-Extraktion (@pdfme/pdf-lib) & JSON-Import
│   │   └── catalogContract.ts         # Schema-Validierung für Templates, Kataloge & Modul-IDs
│   ├── server/
│   │   ├── templateRepo.ts            # Parametrisierte SQL-Queries (Space-Scope, Grants, Suche)
│   │   ├── catalogRepo.ts             # Katalog-Quellen & Cache
│   │   ├── catalogSync.ts             # SSRF-sicherer HTTPS-Sync mit ETag
│   │   ├── handoffRepo.ts             # 30-Minuten-Export-Übergaben
│   │   └── pdfRenderer.ts             # Serverseitiges @pdfme/generator-Rendering
│   └── client/                        # React-UI (Designer, Formular, Space- & System-Panels)
├── docs/                              # Docs-as-Code (4 Hauptsektionen + Plugin-Integration)
└── tests/                             # Manifest-, Katalog-, Server- & Client-Tests
```

## 3. Datenbankschema (`plugin_pdfme`)

| Tabelle | Zweck |
| --- | --- |
| `catalog_sources` | Konfigurierte HTTPS-Katalogquellen inkl. ETag & TTL |
| `catalog_cache` | Validierte Katalog-Snapshots je Quelle |
| `team_templates` | Vorlagen im `user`- oder `space`-Scope (`space_id`, `published`, `target_modules`, `template_json`) |
| `export_handoffs` | Kurzlebige (30 Min.), nutzergebundene Export-Übergaben für Fremd-Module |

Migration `004_unified_space_scope.sql` ergänzt `space_id`, migriert bestehende `club`/`team`-Einträge verlustfrei auf `scope_type = 'space'` und legt den partiellen Index `idx_team_templates_space_published` an. Alle Migrationen sind als Strings in `dist/server.js` eingebettet (kein Runtime-Import von `@sidelineos/plugin-sdk`).

## 4. API-Endpunkte & SDK-v3-Hooks

### Standard-Routen (`/api/v3/plugins/pdfme/me` & `/api/v3/plugins/pdfme/spaces/:spaceId`)

| Methode & Pfad | Beschreibung |
| --- | --- |
| `GET /templates` | Vorlagen des aktiven Scopes (für `MEMBER`/`GUEST` nur `published = true`) |
| `GET /templates/shared` | Vorlagen, die via `ctx.grants` lesend freigegeben wurden |
| `POST /templates` | Neue Vorlage anlegen (`409` archiviert, `423` gesperrt, `403` ohne Admin-Recht) |
| `GET / PATCH / DELETE /templates/:id` | Einzelvorlage laden (inkl. Grant-Prüfung), aktualisieren oder löschen |
| `POST /templates/:id/render` | Serverseitiges PDF-Rendering mit PDF-Metadaten |
| `GET / POST / DELETE /templates/:id/grants` | Principal-Freigaben (`user:*`, `space:*`, `space-role:*:*`) auflisten, erteilen oder entziehen |
| `GET /catalog-templates` & `POST /templates/import-catalog` | Katalog durchsuchen & Copy-on-Import |

### System-Routen (`/api/v3/plugins/pdfme/system`)

- `GET / POST /catalog-sources`, `PATCH / DELETE /catalog-sources/:id`, `POST /catalog-sources/:id/sync`, `POST /catalog-sources/sync-all`, `GET /catalog-templates` (ausschließlich Sysadmins).

### SDK-v3-Hooks

- **`searchEntities(query, ctx)`:** Liefert bis zu 10 Treffer im Format `sideline://pdfme/template/<id>` mit Route `/template/<id>`.
- **`ctx.grants`:** Liest und verwaltet lesende Freigaben über Principals.
- **`ctx.metrics`:** Emittiert nicht-blockierend `pdf_rendered`, `pdf_export_rendered`, `pdf_handoff_created`, `template_created`, `template_imported_catalog` und `template_shared`.

## 5. Cross-Plugin-Export-Integration

Die vollständige Integrationsanleitung inkl. Copy-Paste-TypeScript-Client für andere SidelineOS-Plugins liegt unter:

- **[Plugin-Integration & Export-API (SDK v3.0)](04-entwicklung/plugin-integration.md)**

## 6. Build- & Packaging-Regeln

- `@pdfme/*`-Pakete sind strikt auf **`6.2.8`** gepinnt.
- Das Client-Bundle (`dist/client.js`) ist self-contained; Styles (`dist/client.css`) sind unter `.sideline-pdfme-root` gekapselt.
- `scripts/pack.mjs` erzeugt `build-release/pdfme.tar.gz` (< 50 MiB) inkl. aller Dateien in `migrations/` und `build-release/pdfme.tar.gz.sha256`.


---

# Plugin: playbook
_Quelle: `content/playbook/docs/04-entwicklung.md`_

---
title: Entwicklung, Datenbankschema & Release
plugin: playbook
sdkVersion: "3.0"
order: 4
---

# Entwicklung, Datenbankschema & Release

## Verzeichnisstruktur

```text
├── plugin.json                      # SDK-v3.0-Manifest (Permissions, profileTabs, entities, entityRoutes)
├── migrations/
│   ├── 001_playbook_init.sql        # Basis-Tabellen (unveränderlich – Core SHA-256)
│   ├── 002_playbook_v2_metadata.sql # Storage-Key, SHA-256, Play-Type (unveränderlich)
│   ├── 003_playbook_multiscope.sql  # Multi-Scope & Profil-Sichtbarkeit (unveränderlich)
│   ├── 004_github_sync.sql          # GitHub-Sync-Konfiguration & 3-Wege-State (unveränderlich)
│   ├── 005_sdk_v3_spaces_and_boards.sql # Space-Migration, Multi-Sport-Spalten & Blöcke (unveränderlich)
│   └── 006_entity_views.sql         # Persönliche Play-Ansichtshistorie (`last-viewed-play`)
├── src/
│   ├── sdk.d.ts                     # Vollständiger lokaler @sidelineos/plugin-sdk v3.0 Typvertrag
│   ├── server.ts                    # Backend-Plugin (CRUD, Entity-Hooks, View-Tracking, Grants, Metrics)
│   ├── client.tsx                   # Frontend-Einstieg (HauptAnsicht, ProfileTab, EntityEmbed)
│   ├── domain/                      # Reine Fachlogik (Formationen, Routen, Annotationen, Blöcke, Packs, Entities)
│   ├── services/                    # API-Client, GitHub-Client & GitHub-Routen
│   ├── ui/                          # React-Komponenten (Editor, Manager, EntityEmbed, Präsentation, Export)
│   └── preview/                     # Lokaler Standalone-Preview-Harness inkl. In-Memory-DB
├── scripts/
│   ├── build.mjs                    # esbuild-Bundling (Core-Externals + gescopetes CSS)
│   ├── pack.mjs                     # USTAR-.tar.gz-Release-Archiv + SHA-256
│   └── export-baseplays-repo.mjs    # Generator für sidelineos-playbook-baseplays
└── tests/
    ├── domain.test.mjs              # Domain- & Serialisierungs-Tests
    ├── server.test.mjs              # Backend-API-, RBAC-, Tombstone- & SDK-v3.0-Tests
    └── plugin.test.mjs              # Manifest-, Bundle-, CSS-Zero-Leak-, Migrations- & Docs-Tests
```

## Lokale Befehle

```bash
# Abhängigkeiten installieren
npm install --legacy-peer-deps

# Lokale Vorschau auf Port 3000 starten
npm run dev

# Typprüfung (TypeScript)
npm run lint

# Automatisierte Test-Suite (Domain, Server, Manifest, CSS-Zero-Leak, Docs)
npm test

# Produktive Plugin-Bundles (dist/client.js, dist/server.js, dist/client.css)
npm run build:plugin

# Signierbares Release-Archiv erzeugen (build-release/playbook.tar.gz)
npm run pack:plugin
```

## Architektur- & Sicherheitsregeln

1. **Migrationen `001`–`004` niemals ändern:** SidelineOS-Core prüft SHA-256-Prüfsummen angewandter Migrationen. Neue Schemaänderungen gehören ausschließlich in neue Migrationsdateien.
2. **Exakte 6 Core-Externals:** `dist/client.js` bindet ausschließlich `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, `lucide-react` und `zod` als Externals ein und importiert zur Laufzeit niemals `@sidelineos/plugin-sdk`.
3. **CSS-Zero-Leak & Theme-Tokens:** Jede Regel in `dist/client.css` ist strikt auf `.playbook-plugin-root` gescoped. Es werden ausschließlich `--sl-*`-Design-Tokens verwendet (`bg-sl-surface`, `text-sl-heading`, `border-sl-border`, …) – keinerlei `slate-*`-Klassen.
4. **Sicherheit:** Ausschließlich parametrisiertes SQL (`$1, $2, …`), serverseitige RBAC- und Statusprüfungen (`403`/`409`/`423`), strenge `sideline://`-URI-Validierung und keinerlei `dangerouslySetInnerHTML`.
5. **Umgebungsvariablen:** Siehe [`.env.example`](https://github.com/moritztw/SidelineOS-playbook/blob/main/.env.example) im Repository (insbesondere `PLAYBOOK_GITHUB_SECRET` für die AES-256-GCM-Verschlüsselung gespeicherter GitHub-Tokens).

## Release & Docs-Sync

- **Plugin-Release:** Ein Git-Tag `v3.x.y` startet `.github/workflows/release.yml` (Lint, Tests, `pack:plugin`, GitHub-Release mit `playbook.tar.gz`, `.sha256` und `plugin.json`).
- **Docs-as-Code-Sync:** `.github/workflows/sync-docs.yml` prüft bei Änderungen an `docs/**`, `README.md`, `plugin.json` oder `package.json` alle Doku-Kapitel und das SVG-Logo, erzeugt `meta.json` und spiegelt die Dokumentation via `DOCS_SYNC_TOKEN` nach `moritztw/SidelineOS` (`content/playbook/`).


---

# Plugin: plugin-store
_Quelle: `content/plugin-store/docs/04-entwicklung.md`_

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


---

# Plugin: runbook
_Quelle: `content/runbook/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Architektur, PostgreSQL-Schema, Zwei-Pass-Zeit-Engine, SDK-v3-API, pdfme-Feldmapping und Tests."
section: entwicklung
order: 40
pluginId: "runbook"
category: "organisation"
audience:
  - developer
---

# Entwicklung – SidelineOS-runbook (SDK v3.0)

## 1. Lokales Setup & Skripte

```bash
npm install
npm run dev          # Lokale SDK-v3.0-Host-Vorschau auf Port 3000
npm run lint         # TypeScript-Typprüfung (tsc --noEmit)
npm run build        # Vorschau + dist/client.js, dist/client.css & dist/server.js
npm test             # Automatisierte Domain-, Backend- & Vertrags-Tests
npm run pack:plugin  # USTAR .tar.gz + SHA-256 unter build-release/
```

## 2. Datenbank-Schema (`plugin_runbook`)

Migration `migrations/001_init_plugin_runbook.sql` legt zwei isolierte Tabellen im Schema `plugin_runbook` an (kein direkter Zugriff auf `core.*` oder fremde Plugin-Schemas):

- `block_definitions`: Benutzerdefinierte Blocktypen je `(scope_type, scope_id, slug)` inkl. Visual-Konfiguration, Feldschema, Standard-Zeitmodus und Standard-Regeln.
- `runbooks`: Event-Runbooks (`kind = 'event'`), Entwürfe (`draft`) und Vorlagen (`template`) inkl. indizierter `event_uri` für O(1)-Calendar-Lookups.

## 3. Zwei-Pass-DAG-Zeit-Engine (`src/domain/timing.ts`)

1. **Pass 1 (Vorwärts-Verhandlung):** Topologische Auswertung über Track-Sequenzen, gemeinsame Phasen, `mergeTrackIds`-Treffpunkte und explizite `couplings` (`after_end` / `sync_start`) sowie Fixzeit-Anker (`fixedStartTime`). Zyklische Abhängigkeiten werden vor dem Speichern abgewiesen (`400 COUPLING_CYCLE`).
2. **Pass 2 (Anker-Füllung):** Löst alle `durationMode = 'until_next_anchor'`-Slots gegen den frühesten nachfolgenden Anker (Fixzeit, gekoppelter Treffpunkt, nächste gemeinsame Phase oder `runbook.endTime`) auf.

## 4. `pdfme`-Feldmapping (`module=runbook`)

Standardisierte 1:1-Felder in `inputs[0]` (für Profile `master`, `group`, `notice`):

`spaceName`, `runbookTitle`, `runbookSubtitle`, `eventTitle`, `eventDate`, `eventTime`, `eventLocation`, `viewProfile`, `metaSummary`, `checklistTable` (`[Block, Punkt, Status]`), `timelineTable` (`[Zeitraum, Dauer, Gruppe, Titel, Verantwortlich, Details]`), `generatedDate`.

## 5. Build-Vertrag (6 Core-Externals & CSS-Zero-Leak)

- `dist/client.js` externalisiert strikt `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, `lucide-react` und `@sidelineos/plugin-sdk`.
- `dist/client.css` kapselt alle Regeln unter `.sl-runbook-scope` und nutzt ausschließlich `--sl-*`-Theme-Tokens.
- `dist/server.js` enthält keinerlei Runtime-Import von `@sidelineos/plugin-sdk`.


---

# Plugin: storage-s3
_Quelle: `content/storage-s3/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Lokales Setup, Architektur, Datenbankschema, StorageDriverAdapter-Vertrag und Build/Test-Ablauf für SidelineOS-storage-s3."
section: entwicklung
order: 40
pluginId: "storage-s3"
category: "core"
audience:
  - developer
---

# Entwicklung – `SidelineOS-storage-s3`

## Lokales Setup

```bash
npm install
npm run dev          # Lokale S3-Node-Workbench & Driver-Testkonsole auf Port 3000
npm run lint         # TypeScript-Prüfung (tsc --noEmit)
npm test             # Plugin-Build + vollständige hermetic Node-Testsuite
npm run pack:plugin  # Erzeugt build-release/storage-s3.tar.gz + .sha256
```

Die lokale Vorschau (`src/dev/PreviewApp.tsx`) startet eine In-Memory-Mock-Umgebung mit Beispiel-System-Nodes, Multi-Pool-BYO-Nodes (`space:space-eagles`, `user:usr-coach-01`) sowie einer `StorageDriverAdapter`-Testkonsole.

## Architektur & Modulstruktur

```text
migrations/
  001_storage_s3_schema.sql              # Basisschema: storage_nodes, cleanup_queue, storage_job_runs
  002_storage_quota_policies.sql         # Legacy-Schema (für idempotente Upgrades beibehalten)
  003_storage_s3_byo_owner_scope.sql     # Ergänzt owner_scope & Scoped-Indizes
  004_storage_s3_space_owner_scope.sql   # SDK v3.0: migriert club:<id> -> space:<id>
src/
  manifest.ts                            # Lädt plugin.json (SDK 3.0, catalogCategory: "core")
  server.ts                              # Backend-Plugin: storageDriver + System-Admin-REST-API
  client.tsx                             # Client-Plugin: SettingsPanel (storage-nodes)
  services/
    s3Driver.ts                          # StorageDriverAdapter (driverId: 's3') + BYO Self-Service
    s3Provider.ts                        # S3Client-Cache (Map<nodeId>), Entschlüsselung & Health-Check
    storageOperations.ts                 # CRUD für System-Nodes + Legacy-Cleanup-Drain
    ssrfGuard.ts                         # DNS-SSRF-Guard für BYO-Endpoints (node:dns/promises + node:net)
    crypto.ts                            # AES-256-GCM + HKDF-SHA256 Secret-Verwaltung
    validation.ts                        # Eingabe-, Key- & ownerScope-Validierung (space:* / user:*)
  components/
    StorageSettingsPanels.tsx            # Scoped Wrapper (.sideline-storage-s3-root)
    StorageNodesPanel.tsx                # System-Node-Tabelle + Read-Only BYO-Übersicht
    NodeFormModal.tsx                    # System-Node-Formular mit Provider-Presets
```

## Datenbankschema (`plugin_storage_s3`)

Die zentrale Tabelle `plugin_storage_s3.storage_nodes` speichert System- und BYO-Nodes gemeinsam, strikt getrennt über `owner_scope`:

| Spalte | Typ | Beschreibung |
|---|---|---|
| `node_id` | `TEXT PRIMARY KEY` | Global eindeutige Node-ID (System z. B. `garage-eu-1`, BYO automatisch `byo-<12-hex>`) |
| `owner_scope` | `TEXT NOT NULL DEFAULT 'system'` | `'system'`, `'space:<spaceId>'` oder `'user:<userUuid>'` |
| `label` | `TEXT NOT NULL` | Anzeigename |
| `endpoint` | `TEXT NOT NULL` | S3-Endpoint-URL |
| `region` | `TEXT NOT NULL` | S3-Region (Standard `'auto'`) |
| `bucket` | `TEXT NOT NULL` | Ziel-Bucket |
| `access_key_enc` | `TEXT NOT NULL` | AES-256-GCM Chiffretext (`v1:...`) |
| `secret_key_enc` | `TEXT NOT NULL` | AES-256-GCM Chiffretext (`v1:...`) |
| `force_path_style` | `BOOLEAN NOT NULL` | Path-Style-Routing |
| `is_default` | `BOOLEAN NOT NULL` | Nur im Scope `'system'` zulässig (partieller Index) |
| `status` | `TEXT NOT NULL` | `'ACTIVE' \| 'DRAINING' \| 'READONLY'` |

Ein `owner_scope` besitzt bewusst **keinen** alleinigen `UNIQUE`-Constraint, sodass Spaces und Benutzer beliebig viele BYO-Pools anlegen können.

## Schnittstellen

### Ausgehender `StorageDriverAdapter` (`driverId: "s3"`)
- **Metadaten:** `capabilities: { directPresignedUrls: true, multipartUpload: true }`, `supportsSelfService: true`, deklaratives `configSchema` (`endpoint`, `region`, `bucket`, `accessKeyId`, `secretAccessKey` mit `secret: true`, `forcePathStyle`).
- **Basis- & Direkt-Transfer-Methoden:** `listNodes`, `healthCheck`, `statObject`, `listObjects`, `readObjectStream`, `writeObjectStream`, `deleteObject`, `presignUpload`, `presignDownload`, `initiateMultipartUpload`, `presignMultipartPart`, `completeMultipartUpload`, `abortMultipartUpload`. Alle akzeptieren sowohl bare `nodeId` als auch `s3:<nodeId>`.
- **Self-Service BYO-Methoden:**
  - `testScopedNodeConfig({ ownerScope, config })`: DNS-SSRF-Guard + `HeadBucket` + `ListObjectsV2 (MaxKeys=1)` + `PutObject` / `HeadObject` / `DeleteObject` unter `spaces/<spaceId>/.sidelineos-probe-*` bzw. `users/<userUuid>/.sidelineos-probe-*` mit `finally`-Cleanup und Secret-Redaction.
  - `upsertScopedNode({ ownerScope, nodeId?, label, config })`: Akzeptiert ausschließlich `space:<id>` und `user:<uuid>` (`club:<id>` wird mit `400 INVALID_OWNER_SCOPE` abgelehnt), generiert bei Neuanlage `byo-<12-hex>`, prüft Scope-Eigentümerschaft (`403 BYO_NODE_SCOPE_MISMATCH`), erhält bestehende verschlüsselte Secrets bei Updates ohne Credential-Wechsel und invalidiert den `S3Client`-Cache.
  - `deleteScopedNode({ ownerScope, nodeId })`: Prüft Scope-Eigentümerschaft (`403`/`404`), entfernt die Zeile und invalidiert den Cache.

### System-Admin-Endpunkte (`/api/v3/plugins/storage-s3/system/*`)
Alle Routen erfordern `req.scope === 'system'` und `ctx.user.istSysadmin === true`:

| Methode | Pfad | Beschreibung |
|---|---|---|
| `GET` | `/status` | Driver-Status, Capability-Check, System- & BYO-Node-Zähler (`byoTotal`, `byoSpace`, `byoUser`) |
| `GET` | `/nodes` | Listet System- und BYO-Nodes (Zugangsdaten maskiert) |
| `POST` | `/nodes` | Legt neuen System-Node verschlüsselt an |
| `PUT` / `PATCH` | `/nodes/:nodeId` | Aktualisiert System-Node (`403` auf BYO-Nodes) |
| `POST` | `/nodes/:nodeId/default` | Setzt System-Standard-Node (`403` auf BYO-Nodes) |
| `POST` | `/nodes/:nodeId/health` | Führt `HeadBucket`-Prüfung aus |
| `DELETE` | `/nodes/:nodeId` | Entfernt System-Node (`403` auf BYO-Nodes) |
| `GET` / `POST` / `DELETE` | `/cleanup-queue*` | Kontrolliertes Leeren von v1.x-Altbeständen |

## Build, Tests & Release

- **Plugin-Bundle:** `scripts/build.mjs` erstellt `dist/client.js`, `dist/client.css` (isoliert unter `.sideline-storage-s3-root`) und `dist/server.js`.
- **Tests:** `tests/plugin.test.mjs` testet hermetic per `node:test` alle Driver-Methoden, AES-256-GCM-Verschlüsselung, DNS-SSRF-Guard, Probe-Cleanup, Multi-Pool pro Scope, Scope-Isolation, Sysadmin-Schutz, Migrationen und das USTAR-Packaging.
- **Release- & Docs-Workflows:** `.github/workflows/release.yml` baut und veröffentlicht `storage-s3.tar.gz` + `.sha256`; `.github/workflows/sync-docs.yml` spiegelt `docs/` und `README.md` automatisch nach `moritztw/SidelineOS/content/storage-s3/`.


---

# Plugin: storage
_Quelle: `content/storage/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Technische Architektur von SidelineOS-storage v0.3.0: PostgreSQL-Schema, StorageDriverRouter, 2-Ebenen-Migrations-Engine, REST-API und SDK-Hooks."
section: entwicklung
order: 40
pluginId: "storage"
category: "core"
audience:
  - developer
---

# Entwicklung & Architektur

## 1. Lokales Setup & Skripte

```bash
npm install
npm run lint     # TypeScript-Typprüfung (tsc --noEmit)
npm test         # End-to-End- & Vertragstests (node --test)
npm run build    # Bundle dist/client.js, dist/client.css (scoped), dist/server.js
npm run pack     # Erzeugt build-release/storage.tar.gz + .sha256
npm run dev      # Interaktive Preview-Workbench auf Port 3000
```

## 2. Datenbankschema (`plugin_storage`)

Alle Tabellen liegen isoliert im Plugin-Schema `plugin_storage` (`migrations/001..003`):

| Tabelle | Zweck |
|---|---|
| `storage_quota_policies` | Globale Standard-Quotas (`scope_type`: `space` \| `user`), Soft-Limit %, Default-Node |
| `scope_quota_overrides` | Explizite Unbegrenzt-Markierungen (`owner_scope`: `space:<id>` \| `user:<uuid>`) |
| `storage_object_locations` | **Single Source of Truth** für physische Objekt-Standorte (`object_key` PK, `owner_scope`, `qualified_node_id`, `pool_kind`, `plugin_id`, `entity_uri`, `size_bytes`, `etag`, `updated_at`) |
| `cleanup_queue` | Verzögerte Löschungen & Retry-Queue mit exponentiellem Backoff (`driver_id`, `node_id`, `object_key`, `attempts`, `next_retry_at`) |
| `storage_job_runs` | Audit-Log (`RECONCILE`, `MIGRATE`, `MIGRATE_OBJECTS`, `COPY_OBJECTS`, `CLEANUP`) |

## 3. Transparentes Multi-Pool-Routing (`StorageDriverRouter`)

`StorageDriverRouter` (`src/services/driverRouter.ts`) implementiert `StorageProviderAdapter`:

- **Upload (`presignUpload`, `putObject`, `initMultipartUpload`):** Schreibt auf den explizit angeforderten `nodeId` (sofern für den Scope zulässig) oder den Default-Upload-Node des Scopes und protokolliert den physischen Standort best-effort in `storage_object_locations`.
- **Download, Stat & Delete (`presignDownload`, `getObjectStream`, `statObject`, `deleteObject`):** Prüft **zuerst** `storage_object_locations` anhand von `object_key`. Liegt ein Objekt (z. B. nach feingranularer Einzel-Migration) auf einem BYO-Archiv-Node, wird der Aufruf transparent dorthin geroutet – Fach-Plugins benötigen keinerlei Wissen über physische Nodes.

## 4. 2-Ebenen-Migrations-Engine

### Ebene 1: In-Scope-Objekt- & Datensatz-Tiering (`migrateScopeObjects`)
- Verschiebt selektive `objectKeys[]`, einen `prefix` oder eine `entityUri` (z. B. `sideline://video/video/vid-101`) innerhalb desselben Scopes auf einen anderen aktiven Pool (`system`, `inherited` oder `byo`).
- **Quota-Konsistenz:** Berechnet das exakte `systemQuotaDeltaBytes` vorab. Bei BYO → System prüft die Engine die verfügbare System-Quota und bricht bei Überschreitung atomar mit `413 STORAGE_QUOTA_EXCEEDED` ab. Nach erfolgreicher Kopie + `statObject`-Verifikation wird `storage_object_locations` umgeschaltet, die Core-System-Quota angepasst und das Quellobjekt verzögert in `cleanup_queue` eingereiht.

### Ebene 2: Cross-Scope-Kopier-Engine (`copyObjectsAcrossScopes`)
- Ermöglicht verifizierte Server-zu-Server-Kopien über Scope-Grenzen hinweg (z. B. `space:<clubId>` → `user:<userUuid>`), ohne Quellobjekte zu löschen.
- **Verantwortungstrennung:** Fach-Plugins prüfen Fachrechte, klonen ihre eigenen Datenbank-Metadaten (inkl. neuem Ziel-`objectKey` und Ziel-`entityUri`) und delegieren das Kopieren der Binärdaten an `storage`.

## 5. REST-API-Endpunkte

### System-Admin (`global`, `user.istSysadmin === true`)
- `GET /status`, `GET /drivers`, `GET /drivers/:driverId/nodes/:nodeId/health`
- `GET|PUT /quota-policy`, `POST /quota-policy/apply-defaults`, `GET|PUT /user-quota-policy`
- `GET /spaces`, `PUT /spaces/:spaceId/quota`, `POST /spaces/:spaceId/reconcile`, `PUT /spaces/:spaceId/node`, `POST /spaces/:spaceId/migrate-node`
- `GET /spaces/:spaceId/locations`, `POST /spaces/:spaceId/migrate-objects`
- `GET /users`, `PUT /users/:userUuid/quota`, `POST /users/:userUuid/reconcile`, `PUT /users/:userUuid/node`, `POST /users/:userUuid/migrate-node`
- `GET /users/:userUuid/locations`, `POST /users/:userUuid/migrate-objects`
- `POST /copy-objects`
- `GET /cleanup-queue`, `POST /cleanup-queue/process`, `DELETE /cleanup-queue/:id`, `GET /jobs`

### Self-Service (`user` & `space`, `SPACE_ADMIN` im Space-Kontext)
- `GET /self-service/overview` (Status, alle verfügbaren Pools inkl. Objekt-/Byte-Statistik, BYO-Nodes, verfügbare Driver, `spaceStatus` & `lockInfo`)
- `GET /self-service/locations` (Filterbar nach `nodeId`, `pluginId`, `entityUri`, `prefix`, `search`)
- `POST /self-service/migrate-objects` (Ebene-1-Migration im eigenen Scope)
- `POST /self-service/nodes/test`, `POST /self-service/nodes`, `PUT|DELETE /self-service/nodes/:driverId/:nodeId`
- `POST /self-service/activate`
- `GET /self-service/child-spaces`, `PUT /self-service/child-spaces/:childSpaceId/quota`

## 6. CSS-Kapselung (Theme Engine 2.0)

`scripts/build.mjs` kompiliert `src/styles.css` mit Tailwind CSS v4 ohne Preflight und kapselt sämtliche Utilities sowie Theme-Variablen strikt unter `[data-sl-plugin="storage"]`. Drei Build-Guards stellen sicher, dass weder `@layer base` noch globale `:root`-`--sl-*`-Überschreibungen ausgeliefert werden.

## 7. Weiterführende Architektur-Handshakes

Details zur Migration von `SidelineOS-storage-s3` auf SDK v3.0 sowie zu optionalen Core-SDK-v3.x-Erweiterungen für Fach-Plugins finden sich in [`docs/handshakes/sdk-v3-storage-ecosystem-handshake.md`](handshakes/sdk-v3-storage-ecosystem-handshake.md).


---

# Plugin: templateplugin
_Quelle: `content/templateplugin/docs/04-entwicklung.md`_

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


---

# Plugin: themepack
_Quelle: `content/themepack/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Architektur, Datenbank-Schema, API-Endpunkte, SDK-v3-Hooks, Theme-Erstellung und Tests."
section: entwicklung
order: 10
pluginId: "themepack"
category: "core"
audience:
  - developer
---

# Entwicklung

## Lokales Setup

```bash
npm install
npm run dev              # Lokales Theme-Engine-2.0-Studio + Sysadmin-Katalog-Vorschau (Port 3000)
npm run sync:themes      # Synchronisiert themes/*.json -> plugin.json
npm run validate:catalog # Validiert catalog-repo/ (Schema, Tokens, WCAG, SHA-256)
npm run lint             # TypeScript-Prüfung (tsc --noEmit)
npm test                 # Build + Manifest-, Theme-, SSRF-, Katalog-Sync- & Archiv-Tests
npm run pack:plugin      # Erzeugt build-release/themepack.tar.gz (+ .sha256 + plugin.json)
```

## Projektstruktur & Architektur

```text
├── plugin.json                     # SDK-v3.0-Manifest inkl. 9 eingebetteter Offline-Themes
├── migrations/
│   └── 001_themepack_schema.sql    # Isoliertes Plugin-Schema (plugin_themepack)
├── themes/                         # Kuratierte Offline-Presets (<id>.json + _vorlage.json)
├── catalog-repo/                   # Eigenständige Vorlage für SidelineOS-theme-catalog (nicht im Tarball)
├── scripts/
│   ├── sync-themes.mjs             # Synchronisiert themes/*.json deterministisch nach plugin.json
│   ├── build.mjs                   # esbuild- & Tailwind-v4-Build -> dist/client.js, dist/client.css & dist/server.js
│   └── pack.mjs                    # USTAR-konformes .tar.gz ohne Fremd-Abhängigkeiten
└── src/
    ├── client.tsx                  # SDK-v3.0-Client-Einstieg (SettingsPanel + ErrorBoundary)
    ├── server.ts                   # SDK-v3.0-Backend-Einstieg (migrations, listThemePresets, Router)
    ├── client/                     # SystemThemeCatalogPanel & typisierter API-Client
    ├── server/                     # SSRF-URL-Guard (urlGuard.ts) & Katalog-Sync (catalogSync.ts)
    └── shared/                     # Theme-Engine-2.0-Validator & Katalog-Vertrag (schemaVersion: 1)
```

## Datenbank-Schema (`plugin_themepack`)

Definiert in `migrations/001_themepack_schema.sql`:

- **`theme_catalog_sources`:** Speichert konfigurierte HTTPS-Katalog-Quellen (`id`, `label`, `url`, `kind`, `enabled`, `cache_ttl_minutes`, `etag`, `last_fetched_at`, `last_error`, `cached_catalog_json`, `created_at`).
- **`cached_catalog_themes`:** Speichert verifizierte und validierte Theme-JSONs (`source_id`, `theme_id`, `version`, `sha256`, `enabled`, `preset_json`, `synced_at`).

Da alle Tabellen rein global sind (keine `club_id`/`team_id`-Spalten), war für das Unified Space Model (`0.3.0`) keine Schema-Umstellung erforderlich.

## SDK-v3.0-Hooks & API-Endpunkte

### Backend-Hooks (`src/server.ts`)
- **`listThemePresets({ db })`:** Liefert die deduplizierte Liste aus den 9 eingebetteten Offline-Themes plus allen aktivierten Katalog-Themes aus aktiven Quellen. Bei Datenbank- oder Validierungsfehlern greift fehlertolerant der Fallback auf die 9 eingebetteten Presets.
- **`handlePublicRequest`:** `GET /api/v3/public/plugins/themepack/themes` (Alias `/presets`) gibt dieselbe aktive Theme-Liste als JSON zurück.

### Geschützte System-Admin-Endpunkte (`/api/v3/plugins/themepack/system/*`)

Alle Endpunkte erfordern `ctx.user.istSysadmin === true`:

| Methode | Pfad | Zweck |
|---|---|---|
| `GET` | `/catalog-sources` | Listet offizielle & eigene Katalog-Quellen inkl. Cache-Zähler |
| `POST` | `/catalog-sources` | Legt eine neue HTTPS-Katalog-Quelle an (SSRF-geprüft) |
| `PATCH` | `/catalog-sources/:sourceId` | Aktualisiert Name, URL (nur `custom`), TTL oder Aktiv-Status |
| `DELETE` | `/catalog-sources/:sourceId` | Entfernt eine eigene Quelle inkl. gecachter Themes (`official` geschützt) |
| `POST` | `/catalog-sources/:sourceId/sync` | Synchronisiert eine einzelne Quelle (ETag/304, SHA-256, WCAG) |
| `POST` | `/catalog-sources/sync-all` | Synchronisiert alle aktivierten Quellen |
| `GET` | `/themes` | Listet eingebettete und gecachte Katalog-Themes für das Admin-Panel |
| `PATCH` | `/themes/:sourceId/:themeId` | Schaltet ein einzelnes externes Katalog-Theme aktiv/inaktiv |

## Neues eingebettetes Theme anlegen

1. `themes/_vorlage.json` nach `themes/<theme-id>.json` kopieren (Dateiname muss exakt der `"id"` entsprechen).
2. Alle 38 `--sl-*`-Tokens, `style`, `backdrop` und `typography` (nur Core-Font-Presets) anpassen.
3. `npm test` ausführen — synchronisiert automatisch `plugin.json` und prüft alle Grenzwerte sowie WCAG-Kontraste.

## Release- & Dokumentations-Workflows

- **`.github/workflows/release.yml`:** Führt bei Git-Tags (`v*`) `lint`, `test` und `pack:plugin` aus und veröffentlicht `themepack.tar.gz`, `.sha256` und `plugin.json` als GitHub Release.
- **`.github/workflows/sync-docs.yml`:** Spiegelt `README.md` und `docs/` bei Pushes auf `main` inklusive generierter `meta.json` automatisch in `moritztw/SidelineOS` unter `content/themepack/`.


---

# Plugin: video
_Quelle: `content/video/docs/04-entwicklung.md`_

---
title: "Entwicklung"
description: "Architektur, lokales Setup, Datenbankschema, API-Vertrag, SDK-v3.0-Hooks sowie Test- und Release-Prozess."
section: entwicklung
order: 10
pluginId: "video"
category: "tactics"
audience:
  - developer
---

# Entwicklung

Technische Referenz für Entwicklung, Erweiterung, Tests und Packaging des Videoanalyse-Plugins (`video`).

## 1. Lokales Setup

```bash
npm install
npm run dev          # Lokale Preview-Sandbox (SDK v3.0 Simulation auf Port 3000)
npm run lint         # TypeScript-Prüfung (tsc --noEmit)
npm test             # Automatisierte Domain- & Backend-Integrations-Tests
npm run pack:plugin  # Baut client.js, server.js und erzeugt video.tar.gz
```

Die lokale Vorschau (`src/dev/PreviewApp.tsx`) simuliert den SidelineOS-Core-Host inklusive Space-/User-Scope-Wechsel, Rollen (`ADMIN`, `STAFF`, `MEMBER`, `GUEST`), Space-Status (`ACTIVE`, `ARCHIVED`, `LOCKED`), Multi-Pool-Storage-Endpunkten und dem Kalender-`EntitySlot`.

## 2. Architektur & Verzeichnisstruktur

```text
├── plugin.json                        # SDK v3.0 Manifest (id: "video", sdkVersion: "3.0")
├── migrations/
│   ├── 001_initial.sql                # Unverändert (Checksummen-Stabilität)
│   ├── 002_club_sharing_and_seasons.sql
│   ├── 003_user_groups_and_bundle_metadata.sql
│   ├── 004_user_scope_and_flexible_sharing.sql
│   └── 005_sdk_v3_unified_spaces_and_slots.sql
├── src/
│   ├── server.ts                      # Express-Router, handlePublicRequest, searchEntities
│   ├── client.tsx                     # Hauptkomponente, Widget, SettingsPanel, EntitySlot
│   ├── sdk.d.ts                       # Typdefinitionen für @sidelineos/plugin-sdk v3.0
│   ├── types/video.ts                 # Domänenmodelle (Reels, Plays, Shares, Pools)
│   ├── services/                      # Domänenlogik (Visibility, Permissions, API-Client, CSV/ZIP)
│   └── components/                    # FilmRoom, Telestration, Sharing, Multi-Pool, Calendar-Slot
├── docs/                              # Docs-as-Code (01..04 + assets/sidelineos-logo.svg)
└── tests/                             # Node Test Runner (domain.test.mjs & plugin.test.mjs)
```

## 3. Datenbank-Schema (`plugin_video`)

Migration `005_sdk_v3_unified_spaces_and_slots.sql` erweitert bestehende Tabellen strikt additiv und idempotent (`ADD COLUMN IF NOT EXISTS`):

- `mod_video_reels`: `event_uri TEXT`, `allowed_tags_json TEXT DEFAULT '[]'`, `storage_node_id TEXT` sowie Index auf `event_uri`.
- `mod_video_shares`: `expires_at TIMESTAMPTZ`, `core_grant_id TEXT`.
- **Regel:** Migrationen `001`–`004` dürfen niemals nachträglich verändert werden, da der Core deren SHA-256-Checksummen prüft.

## 4. API-Endpunkte

### Authentifizierte Plugin-Routen (`/api/v3/plugins/video/...`)

| Methode & Pfad | Zweck |
|---|---|
| `GET /reels?season=...&eventUri=...` | Liste aller zugänglichen Reels inkl. Hybrid-Grants & Kalender-Filter |
| `POST /reels`, `PATCH /reels/:id`, `DELETE /reels/:id` | Reel anlegen, Metadaten/Event-URI aktualisieren, löschen |
| `GET /reels/:id`, `POST /reels/:id/plays/bulk`, `PATCH /plays/:id` | Reel-Details, Plays, Breakdown-Daten |
| `PUT /plays/:id/telestration`, `POST /plays/:id/notes` | Telestration (inkl. `strokeWidth`, freie Farbe) & Coach-Notizen |
| `GET /reels/:id/shares`, `POST /reels/:id/shares`, `DELETE /reels/:id/shares/:shareId` | Hybride Freigaben (`mod_video_shares` + `ctx.grants`) |
| `PATCH /reels/:id/sharing` | Space-Basis-Sichtbarkeit (`PRIVATE_ADMIN`, `SPACE_MEMBERS`, `SELECTED_TAGS`) |
| `POST /reels/:id/public-links`, `DELETE /public-links/:id` | Öffentliche Share-Links verwalten |
| `GET /storage/status`, `GET /storage/pools`, `GET /reels/:id/storage/locations` | Speicher-Status, Multi-Pool-Liste & Objekt-Standorte |
| `POST /storage/presign-upload`, `POST /storage/multipart/*` | Presigned Uploads mit `targetNodeId`, `entityUri`, `sizeBytes` |
| `POST /reels/:id/storage/migrate` | Ebene 1: In-Scope Pool-Tiering (`ctx.storage.migrateObjects`) |
| `POST /reels/:id/storage/copy-to-scope` | Ebene 2: Cross-Scope-Kopie (`ctx.storage.copyObjectsToScope`, auch aus `ARCHIVED`/`LOCKED`) |
| `GET /space/reels`, `GET /space/spaces` | Space-Mediathek für Space-Admins |

### Öffentliche Route

- `GET /api/v3/public/plugins/video/share/:token` (`handlePublicRequest`): Liefert Metadaten und signierte Download-URLs via `getSignedDownloadUrlForSpace` / `getSignedDownloadUrlForUser`.

## 5. SDK-v3.0-Hooks & Erweiterungspunkte

- **Entity-Embed-System (`VideoEntityEmbed`):** Exportiert als `EntityEmbed` in `src/client.tsx`, registriert in `plugin.json` unter `entities` (`reel`, `clip`, Preset `latest-edited-video`) inkl. `listPickableEntities`, `resolveEntities` und `exportEntityData` (`sideline.play-dataset.v1`) in `src/server.ts`.
- **Globale Suche (`searchEntities`):** Exportiert in `src/server.ts`, liefert bis zu 10 Treffer im Format `sideline://video/reel/<id>`.
- **Hybrid-Grants (`ctx.grants`):** Synchronisiert direkte Freigaben automatisch mit `ctx.grants.grant` / `ctx.grants.revoke` und liest geteilte Reels über `ctx.grants.listAccessibleForCurrentUser`.
- **Metriken (`ctx.metrics.increment`):** Meldet `reel_uploaded`, `reel_viewed`, `share_created` und `storage_migrated`.

## 6. Build, Tests & Release

- **Packaging (`scripts/pack.mjs`):** Bundelt `client.tsx` und `server.ts` mit `esbuild`, bündelt `plugin.json`, `migrations/` und `assets/` und erzeugt `video.tar.gz`.
- **CI/CD:**
  - `.github/workflows/release.yml`: Baut, testet, packt und veröffentlicht `video.tar.gz` bei jedem Git-Tag `v*`.
  - `.github/workflows/sync-docs.yml`: Synchronisiert `docs/`, `README.md` und eine automatisch generierte `meta.json` in `moritztw/SidelineOS` unter `content/video/`.


