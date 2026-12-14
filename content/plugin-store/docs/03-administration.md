---
title: "Administration"
description: "Installation, Capability-Freigabe, Katalog-Quellen, Update-Prüfung, Rollback und Sicherheitsgrenzen für Systemadministratoren."
section: administration
order: 10
pluginId: "plugin-store"
category: "core"
audience:
  - admin
---

# Administration

## Erstinstallation & Capability-Freigabe

1. Lade das aktuelle SDK-v3.0-Release-Archiv (`plugin-store.tar.gz`) im Core-Notfall-Admin unter `/admin/system/recovery` hoch (oder installiere es über den Core-CLI-Bootstrap).
2. Gib im Notfall-Admin explizit die privilegierte Capability **`core:plugins-manage`** für `plugin-store` frei.
3. Öffne anschließend **System-Administration → Plugins → Plugin-Store** (`/admin/system/store`).

> **Sicherheitsgrenze:** Ohne freigegebene `core:plugins-manage`-Capability blockieren alle Verwaltungsrouten mit `403 CAPABILITY_REQUIRED` und zeigen einen direkten Hinweis auf `/admin/system/recovery`. Der Store kann niemals selbst privilegierte Capabilities (weder für sich noch für andere Plugins) freigeben.

## Erforderliche Berechtigungen

| Berechtigung | Typ | Zweck |
|---|---|---|
| `db:plugin-schema` | Standard | Eigenes Schema `plugin_plugin_store` (`catalog_sources`, `release_cache`, `install_history`) |
| `ui:system-panel` | Standard | Registrierung von `/admin/system/store` |
| `core:plugins-manage` | **Privilegiert** | Installation, atomares Upgrade, Rollback, globales Aktivieren/Deaktivieren und Deinstallation |

## Katalog-Quellen konfigurieren

Standardmäßig bindet der Store den offiziellen Index ein:
`https://raw.githubusercontent.com/moritztw/Sidelineos-plugin-catalog/main/catalog.json`

- **Eigener Standard-Katalog (Umgebungsvariable):** Über `PLUGIN_STORE_DEFAULT_CATALOG_URL` in der Core-Umgebung kann eine eigene HTTPS-Index-URL vorgegeben werden.
- **Zusätzliche Vereins-/Partner-Quellen:** Über **Katalog-Quellen** im Store lassen sich weitere HTTPS-JSON-Indizes hinzufügen, synchronisieren, temporär deaktivieren oder entfernen.
- **SSRF-Schutz:** Alle Katalog- und Archiv-URLs erzwingen strikt `https://` ohne Zugangsdaten und blockieren `localhost`, interne Hostnamen sowie private IPv4/IPv6- und Cloud-Metadaten-Netze (`10.0.0.0/8`, `127.0.0.0/8`, `169.254.0.0/16`, `172.16.0.0/12`, `192.168.0.0/16`, `::1`, `fc00::/7`, `fe80::/10`).

## Updates, Rollback & Core-Status

- **GitHub-Release-Prüfung:** Der Update-Checker prüft GitHub-Releases strikt auf **SDK `3.0`** (inkl. `plugin.json`-Prüfung) und schont das GitHub-Rate-Limit per 30-Minuten-Cache und `If-None-Match`-ETag (`304 Not Modified`).
- **Ein-Klick-Upgrade & Self-Update:** Bereits installierte Plugins werden atomar über `ctx.coreAdmin.plugins.upgradePlugin(...)` aktualisiert. Bei einem Self-Update des Stores lädt sich die Oberfläche nach Abschluss automatisch neu (`reloadRequired: true`).
- **Versionsverlauf & Rollback:** Jede Installation und jedes Update wird in `install_history` gespeichert. Für schnelle Rollbacks nutzt der Store `rollbackPlugin` (Blue/Green-Switch) oder lädt gezielt eine frühere Release-Archiv-URL aus dem Verlauf.
- **SidelineOS-Core-Status:** Die kompakte Statuskarte im Store zeigt die laufende Core-Version sowie verfügbare Core-Updates und verlinkt direkt zur Wartungsseite (`/admin/system/maintenance`).
- **Selbstschutz:** Der Plugin-Store verhindert, dass er sich selbst deaktiviert oder deinstalliert (`409 SELF_DISABLE_BLOCKED` / `SELF_UNINSTALL_BLOCKED`).

## Migration von v0.2.x auf v0.3.0

Beim Upgrade von `0.2.x` auf `0.3.0` führt der Core automatisch Migration `002_drop_scope_directory.sql` aus und entfernt die nicht mehr benötigte Tabelle `scope_directory`. Bestehende `catalog_sources`, `release_cache` und `install_history` bleiben vollständig erhalten. Noch installierte Alt-Plugins (SDK `1.0` oder `2.0`) werden im Store crashfrei angezeigt und direkt als Update-Kandidat markiert, sobald ein SDK-`3.0`-Release vorliegt.
