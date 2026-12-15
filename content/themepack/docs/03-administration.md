---
title: "Administration"
description: "Installation, Berechtigungen, HTTPS-Theme-Katalog-Synchronisation und Offline-Betrieb."
section: administration
order: 10
pluginId: "themepack"
category: "core"
audience:
  - admin
---

# Administration

Diese Anleitung richtet sich an **System-Administratoren**, die `SidelineOS-themepack` installieren, globale Theme-Kataloge verwalten und neue Themes für alle Nutzer der Instanz freigeben möchten.

## Installation & Aktivierung

1. **Über den Plugin-Store:** Öffne `/admin/system` → **Plugin-Store** und installiere `SidelineOS ThemePack` (`themepack`).
2. **Manuelle Archiv-Installation:** Lade `themepack.tar.gz` aus dem GitHub-Release über die System-Administration hoch.
3. Aktiviere das Plugin global. Da `themepack` ein `headless`-Plugin mit `scopes: ["global"]` ist, muss es nicht separat in einzelnen Spaces freigeschaltet werden.

## Erforderliche Berechtigungen

| Permission | Typ | Zweck |
|---|---|---|
| `theme:presets` | Standard | Stellt eingebettete und synchronisierte Themes für Core & Nutzer bereit |
| `db:plugin-schema` | Standard | Speichert Katalog-Quellen und gecachte Theme-JSONs im isolierten Schema `plugin_themepack` |
| `ui:system-panel` | Standard | Registriert das Verwaltungs-Panel unter `/admin/system/theme-catalog` |

Das Plugin benötigt **keine privilegierten System-Capabilities**.

## Externe HTTPS-Theme-Kataloge verwalten (`/admin/system/theme-catalog`)

Im System-Admin-Panel unter **Erscheinungsbild → Theme-Katalog** kannst du externe Theme-Quellen pflegen:

- **Offizielle Standard-Quelle:** Standardmäßig ist `https://raw.githubusercontent.com/moritztw/SidelineOS-theme-catalog/main/catalog-repo/catalog.json` vorkonfiguriert. Sie kann pausiert, aber nicht gelöscht werden.
- **Eigene HTTPS-Kataloge hinzufügen:** Über **HTTPS-Katalog hinzufügen** lassen sich beliebige eigene statische Kataloge (z. B. interne Vereins-Themes) einbinden.
- **Synchronisation (ETag / HTTP 304):** Über **Sync** bzw. **Alle Quellen synchronisieren** ruft das Backend die `catalog.json` ressourcenschonend mit `If-None-Match` ab. Nur neue oder geänderte Theme-Dateien werden heruntergeladen.
- **Einzelne Themes steuern:** Jedes synchronisierte Katalog-Theme kann per Klick (**Ausblenden / Freigeben**) für die Benutzer-Galerie ein- oder ausgeschaltet werden.

## Sicherheit, Offline-Betrieb & Datenschutz

- **SSRF-Schutz:** Es sind ausschließlich `https://`-URLs ohne Zugangsdaten zulässig. Private, lokale, Link-Local- und Cloud-Metadata-Adressen (`127.0.0.1`, `10.0.0.0/8`, `169.254.169.254`, `localhost`, `.local`, `.internal`, IPv6-Loopback/ULA) sowie Weiterleitungen dorthin werden vor jedem Request über DNS-Prüfung blockiert.
- **Integrität & Barrierefreiheit:** Jede Theme-Datei wird anhand ihres SHA-256-Hashes aus `catalog.json`, der 38 erlaubten `--sl-*`-Tokens, der zugelassenen Core-Schrift-Presets sowie strenger WCAG-Kontrastregeln (`>= 7.0:1` für Überschriften/Fließtext, `>= 4.5:1` für Sekundär-/Status-/Button-Texte) geprüft. Ungültige Themes werden abgewiesen.
- **Offline-Fallback:** Ohne Internetzugang oder bei nicht erreichbaren Katalog-Servern bleiben sowohl die 9 eingebetteten Themes als auch alle bereits erfolgreich synchronisierten Themes im lokalen DB-Cache voll funktionsfähig.
- **DSGVO / Personenbezug:** Das Plugin speichert keinerlei personenbezogene Daten in `plugin_themepack`. Die persönliche Theme-Auswahl liegt im Core-Benutzerkonto.

## Upgrade-Hinweise (`v0.4.x` → `v0.5.0`)

- `v0.5.0` erfordert `SidelineOS-core >= 0.3.0` (`@sidelineos/plugin-sdk` v3.0).
- Die Datenbanktabellen in `plugin_themepack` bleiben unverändert kompatibel; bestehende Katalog-Quellen und gecachte Themes bleiben beim Upgrade vollständig erhalten.
