---
title: "Überblick"
description: "Zweck, Kernfunktionen, Abgrenzung und Voraussetzungen des SidelineOS Plugin-Store & Updates System-Plugins."
section: ueberblick
order: 10
pluginId: "plugin-store"
category: "core"
audience:
  - admin
  - developer
---

# Plugin-Store & Updates – Überblick

`SidelineOS-plugin-store` ist das offizielle System-Plugin zur zentralen Verwaltung aller Erweiterungen einer SidelineOS-Instanz. Es bindet sich im System-Administrationsbereich unter `/admin/system/store` ein und kapselt Katalog-Verwaltung, GitHub-Release-Prüfung, Ein-Klick-Installation, Updates und Rollbacks.

## Kernfunktionen

- **Externer Standard- & Partner-Katalog:** Synchronisiert den offiziellen SidelineOS-Plugin-Katalog sowie beliebig viele eigene Vereins- oder Partner-Katalog-Indizes (HTTPS-JSON mit 30-Minuten-Cache, ETag und SSRF-Schutz).
- **Strikte SDK-v3.0-Kompatibilitätsprüfung:** Sowohl der Katalog-Parser als auch der GitHub-Release-Checker akzeptieren ausschließlich Plugins für `@sidelineos/plugin-sdk` **v3.0** (`SidelineOS-core >= 0.3.0`).
- **Status- & Kategorie-Filter:** Filtert Plugins nach Installations-/Update-Status (`Alle`, `Installiert`, `Updates`) sowie nach der offiziellen SDK-v3.0-Katalog-Taxonomie (`core`, `organisation`, `tactics`, `creation`, `community`, `data`, `dev`).
- **Atomares Upgrade & Rollback:** Aktualisiert installierte Plugins – inklusive sich selbst – atomar über die Core-Blue/Green-Schnittstelle (`upgradePlugin` / `rollbackPlugin`) und protokolliert die komplette Installationshistorie für gezielte Rollbacks.
- **Core-Update-Statuskarte:** Zeigt den aktuellen Versions- und Update-Status von `SidelineOS-core` (`/api/v3/admin/system/updates/check`) mit direktem Sprung zur Wartungsseite (`/admin/system/maintenance`).
- **Strikte Sicherheitsgrenze:** Privilegierte Capabilities werden im Store transparent angezeigt, jedoch **niemals** durch den Store selbst freigegeben – die Freigabe erfolgt ausschließlich im Core-Notfall-Admin (`/admin/system/recovery`).

## Abgrenzung im Unified Space Model (v0.3.0)

| Zuständigkeit | Ort | Berechtigte Rolle |
|---|---|---|
| Plugins installieren, aktualisieren, zurückrollen, global aktivieren/deaktivieren, deinstallieren | **Plugin-Store** (`/admin/system/store`) | Systemadministrator |
| Privilegierte Capabilities freigeben / Notfall-Installation | **Core-Notfall-Admin** (`/admin/system/recovery`) | Systemadministrator |
| Fach-Plugins für einen konkreten Space aktivieren/deaktivieren | **Space-Einstellungen** (`/spaces/:spaceId/settings`) | Space-Admin |
| Persönliche Plugins für „Mein Bereich“ aktivieren/deaktivieren | **Kontoeinstellungen** (`/settings/account`) | Jeder Nutzer selbst |

## Unterstützte Scopes & Voraussetzungen

- **Surface:** `system`
- **Scopes:** `global`
- **Voraussetzungen:** `SidelineOS-core >= 0.3.0`, `@sidelineos/plugin-sdk` `v3.0`, freigegebene privilegierte Capability `core:plugins-manage`.
