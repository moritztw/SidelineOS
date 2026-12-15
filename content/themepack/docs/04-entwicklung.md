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
