---
title: "Überblick"
description: "Zweck, Funktionsumfang und Architekturrolle der SidelineOS Template-Referenz (SDK v3.0)."
section: ueberblick
order: 10
pluginId: "templateplugin"
category: "dev"
audience:
  - developer
  - admin
  - user
---

# Überblick – Template-Referenz (`templateplugin`)

Die **Template-Referenz** ist die offizielle, schlanke Full-Stack-Kopiervorlage für neue Module im **SidelineOS-Ökosystem** auf Basis von **SidelineOS Core `v0.3.0`** und **`@sidelineos/plugin-sdk` `v3.0`**.

## Zweck & Zielsetzung

- **Sofort lauffähiger Ausgangspunkt:** Deckt Frontend (`dist/client.js`), Backend (`dist/server.js`), SQL-Migrationen, Release-Packaging und Docs-as-Code vollständig ab.
- **Referenz für zentrale SDK-v3.0-Muster:** Zeigt anhand einer minimalen Notiz-Entität die verbindlichen Architektur-Bausteine ohne fachlichen Ballast:
  - **Unified Space Model (`user` & `space`):** Saubere Trennung zwischen persönlichem Bereich („Mein Bereich“) und hierarchischen Spaces (`depth` 0–3).
  - **Principal-Freigaben (`ctx.grants`):** Lesende Freigaben eigener Einträge an andere Spaces oder Nutzer ohne Datenkopie.
  - **2-Säulen-Entity-System (Säule 1):** Bereitstellung konkreter Entitäten (`note`), eines dynamischen Presets (`latest-note` mit Bezugskontexten `space | viewer | pin_creator | member`), `EntityEmbed` (`chip`, `card`, `embed`) sowie universeller Anhänge (`ctx.renderEntityAttachments`).
  - **Globale Suche (`⌘K`) & DSGVO-Kennzahlen:** `searchEntities` (max. 10 Treffer, 800 ms Timeout) und anonymisierte Tageszähler über `ctx.metrics.increment`.
  - **Read-Only- & Lock-Sicherheit:** Konsequente Behandlung archivierter (`409 SPACE_ARCHIVED`), gesperrter (`423 SPACE_LOCKED`) und Gast-Bereiche (`ctx.isReadOnly`).

## Unterstützte Scopes & Voraussetzungen

| Eigenschaft | Wert |
| :--- | :--- |
| **Plugin-ID** | `templateplugin` |
| **Katalog-Kategorie** | `dev` |
| **Navigations-Surface / Sektion** | `app` / `tools` |
| **Unterstützte Scopes** | `user` („Mein Bereich“) und `space` |
| **Minimale Core-Version** | `0.3.0` (`@sidelineos/plugin-sdk` `3.0`) |
| **Privilegierte Capabilities** | Keine erforderlich (nur Standard-Permissions) |

## Weiterführende Dokumentation

- [02 – Nutzer Dokumentation](02-nutzer-dokumentation.md)
- [03 – Administration](03-administration.md)
- [04 – Entwicklung](04-entwicklung.md)
