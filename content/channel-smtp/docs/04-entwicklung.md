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
