---
title: "Überblick"
description: "Kuratierte Theme-Engine-2.0-Presets und dynamischer HTTPS-Theme-Katalog für SidelineOS."
section: ueberblick
order: 10
pluginId: "themepack"
category: "core"
audience:
  - user
  - admin
  - developer
---

# Überblick – SidelineOS ThemePack

**SidelineOS ThemePack** (`themepack`) erweitert `SidelineOS-core` (`>= 0.3.0`, SDK `v3.0`) um sofort nutzbare **Theme-Engine-2.0-Presets** (Hell-, Dunkel-, Glas-, Editorial-, Blueprint- und High-Contrast-Designs) sowie eine **dynamische HTTPS-Katalog-Synchronisation** für System-Administratoren.

## Kernfunktionen

- **9 eingebettete Offline-Themes:** Ein kuratierter Grundstamm (5 Hell, 4 Dunkel) ist direkt in `plugin.json` enthalten und funktioniert vollständig ohne Internetverbindung.
- **Dynamischer HTTPS-Theme-Katalog:** System-Administratoren können neue Community- und Saison-Themes aus [`SidelineOS-theme-catalog`](https://github.com/moritztw/SidelineOS-theme-catalog) sowie eigenen HTTPS-Katalogen nachladen, ohne das Plugin neu zu veröffentlichen.
- **Strenge Sicherheits- & Kontrastprüfung:** Jedes nachgeladene Theme durchläuft SSRF-Schutz, ETag/HTTP-304-Caching, SHA-256-Prüfsummenverifikation, vollständige Validierung aller 38 `--sl-*`-Tokens, Core-Font-Prüfung und strenge WCAG-Kontrastchecks.
- **Nutzerbezogene Theme-Wahl:** Das Plugin überschreibt niemals erzwungen das Design einzelner Spaces oder Nutzer — jede Person wählt ihr bevorzugtes Theme frei in den persönlichen Kontoeinstellungen.

## Enthaltene Offline-Themes

| Theme-ID | Name | Modus | Stil-Schwerpunkt |
|---|---|---|---|
| `sideline-daylight` | Sideline Daylight (Hell) | Hell | Ausgewogenes Tageslicht-Design (`elevated`, `underline`) |
| `generatepress-clean` | Clean Press (Hell) | Hell | Minimalistisches Off-White mit weichen Schatten |
| `ashe-warm` | Ashe Warm Paper (Hell) | Hell | Warmes Elfenbein-Editorial mit `fraunces`-Serifen & Punktraster |
| `studio-flow` | Studio Flow (Hell) | Hell | Große Radien, weiche Buttons & sanfter Farbverlauf |
| `outdoor-high-contrast` | Outdoor High-Contrast (Hell) | Hell | 2px-Rahmen, `brutalist`-Schatten & Maximal-Kontrast für Sonne |
| `matchday-glass` | Matchday Glass (Dunkel) | Dunkel | Transluzente `glass`-Karten mit feinem Raster-Backdrop |
| `smartmag-editorial` | SmartMag Editorial (Dunkel) | Dunkel | Scharfes Graphit-Design mit Editorial-Rot & hoher Dichte |
| `tactics-blueprint` | Tactics Blueprint (Dunkel) | Dunkel | Tiefblaues Taktiktafel-Theme mit 24px-Raster & Outline-Buttons |
| `pitch-oled` | Pitch OLED (Dunkel) | Dunkel | Tiefschwarzes OLED-Theme mit dezentem Radial-Glow |

## Unterstützte Scopes & Voraussetzungen

- **Navigation / Surface:** `headless` (kein eigener Hauptmenü-Eintrag; Bereitstellung der Presets über `theme:presets` plus System-Admin-Panel unter `/admin/system/theme-catalog`).
- **Scopes:** `global` (Instanzweit bereitgestellt, von jedem Benutzerkonto auswählbar).
- **Voraussetzungen:** `SidelineOS-core >= 0.3.0` (`@sidelineos/plugin-sdk ^3.0.0`).
