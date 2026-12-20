---
title: "Administration"
description: "Installation, Freischaltung, Berechtigungen, Datenschutz und Upgrade-Hinweise für SidelineOS-templateplugin."
section: administration
order: 30
pluginId: "templateplugin"
category: "dev"
audience:
  - admin
---

# Administration – `SidelineOS-templateplugin`

Dieses Dokument beschreibt Installation, Berechtigungsmodell, Datenschutz und Betrieb der Template-Referenz in **SidelineOS Core `v0.3.0`**.

## Installation

Das Modul wird als signierbares USTAR-`.tar.gz`-Archiv (`templateplugin.tar.gz`) ausgeliefert und benötigt **keine** privilegierten System-Capabilities.

1. **Über den Plugin-Store (`SidelineOS-plugin-store`):**
   - In der Systemadministration (`/admin/system`) in der Kategorie **`dev`** auswählen und installieren.
2. **Über den Core Notfall-Admin (`/admin/system/recovery`):**
   - **Upload:** Lokal mit `npm run pack:plugin` erzeugte Datei `build-release/templateplugin.tar.gz` hochladen.
   - **HTTPS-Release-URL:** `https://github.com/moritztw/SidelineOS-templateplugin/releases/latest/download/templateplugin.tar.gz` eintragen.
3. **Automatisches Bootstrapping (`CORE_BOOTSTRAP_PLUGINS`):**
   - Release-URL oder lokalen Archivpfad in der Core-`.env` unter `CORE_BOOTSTRAP_PLUGINS` aufnehmen.

## Aktivierung auf System- & Space-Ebene

- **Systemweit:** Nach der Installation in der Systemadministration aktivieren. Der Core führt beim ersten Laden idempotent die SQL-Migration `001_initial_template_notes` im isolierten Schema `plugin_templateplugin` aus.
- **Space-Ebene:** Space-Admins aktivieren das Modul unter `/spaces/<spaceId>/settings` für einzelne Spaces. Im persönlichen Scope (`/me`) steht es allen angemeldeten Nutzern zur Verfügung, sobald es global aktiviert ist.

## Berechtigungen (Least Privilege)

Das Modul fordert ausschließlich **Standard-Permissions** an (keine Sysadmin-Sonderfreigabe erforderlich):

| Permission | Typ | Zweck |
| :--- | :--- | :--- |
| `db:plugin-schema` | Standard | Eigenes, strikt isoliertes PostgreSQL-Schema `plugin_templateplugin` |
| `grants:manage` | Standard | Lesende Principal-Freigaben (`user:*`, `space:*`, `space-role:*`) über `core.resource_grants` |
| `metrics:emit` | Standard | Anonyme Tageszähler (`note_created`, `note_deleted`, `note_grant_created`) via `ctx.metrics` |
| `ui:entity-embed` | Standard | Einbettungs-Komponente (`EntityEmbed`) für Startseiten-Pins, Anhänge und Chips |

## Datenschutz & DSGVO

- **Strikte Mandantentrennung:** Jede Datenbankzeile führt `scope_type` (`'user' | 'space'`) und `scope_id`. Alle Abfragen prüfen den aktiven Scope bzw. explizite Freigaben.
- **Keine Nutzerprofile in Metriken:** Zähler laufen ausschließlich über `ctx.metrics.increment` (tägliches Crypto-Shredding und k-Anonymität `k >= 5` im Core).
- **Kein Daten-Leak bei Entity-Auflösung:** Fehlt die Leseberechtigung auf eine angefragte URI, antwortet `resolveEntities` mit `accessible: false`, `title: "Geschützter Inhalt"` und `unavailableReason: "FORBIDDEN"`.

## Backup, Upgrade & Rollback

- **Backup:** Alle Daten liegen im PostgreSQL-Schema `plugin_templateplugin` und werden durch reguläre Core-Datenbank-Backups mitgesichert.
- **Upgrades & Rollback:** Alle Migrationen folgen dem Expand-and-Contract-Prinzip (streng vorwärtskompatibel). Der Core führt Upgrades atomar per Blue/Green-Switch durch und behält bis zu 2 Vorversionen für ein sofortiges Rollback.
