<p align="center">
  <img src="docs/assets/sidelineos-logo.svg" alt="SidelineOS Logo" width="140" />
</p>

# SidelineOS – Plugin-Store & Updates

> Teil des **[SidelineOS-Ökosystems](https://github.com/moritztw/SidelineOS)** · Kategorie: **`core`** · SDK: **`v3.0`**

Offizielles System-Plugin für `SidelineOS-core` v0.3.0 zur zentralen Verwaltung von Erweiterungen. Es bietet einen externen Plugin-Katalog mit Kategorie-Filtern, strikte SDK-v3.0-Kompatibilitätsprüfung gegen GitHub Releases (inkl. 30-Minuten-Cache & ETag), Ein-Klick-Installation sowie atomares Upgrade und Versions-Rollback.

---

## Zielgruppen

- **Trainer & Spieler:** Profitieren indirekt von einer stets aktuellen, geprüften Auswahl an Fach-Plugins, die sie im eigenen Bereich oder Space nutzen können.
- **Space- & Vereins-Admins:** Aktivieren global bereitgestellte Plugins eigenständig direkt in den Space-Einstellungen ihres Vereins, Teams oder ihrer Unit.
- **System-Admins / Entwickler:** Installieren, aktualisieren und verwalten Plugins zentral über `/admin/system/store`, binden eigene Partner-Kataloge ein und behalten den Core-Update-Status im Blick.

## Abhängigkeiten & Schnittstellen

### Abhängigkeiten
| Abhängigkeit | Version / Typ | Pflicht | Beschreibung |
|---|---|---|---|
| `SidelineOS-core` | `>= 0.3.0` | Ja | Basis-Laufzeit & Unified Space Model |
| `@sidelineos/plugin-sdk` | `^3.0.0` | Ja | SDK-Vertrag (v3.0) |
| `Sidelineos-plugin-catalog` | HTTPS-JSON | Nein | Standard-Katalog (überschreibbar per `PLUGIN_STORE_DEFAULT_CATALOG_URL`) |

### Bereitgestellte Endpunkte & Erweiterungspunkte (Ausgehend)
| Typ | Pfad / Slot / URI | Beschreibung |
|---|---|---|
| API (`system`) | `/api/v3/plugins/plugin-store/system/*` | Katalog-, Update-, Installations-, Historien- & Rollback-API |
| System-Panel | `/admin/system/store` (`store-catalog`) | Grafische Verwaltungsoberfläche in der System-Administration |

### Genutzte Core- & Plugin-Schnittstellen (Eingehend)
| Capability / Hook | Pflicht | Zweck |
|---|---|---|
| `db:plugin-schema` | Ja | Eigenes Schema `plugin_plugin_store` (`catalog_sources`, `release_cache`, `install_history`) |
| `ui:system-panel` | Ja | Einbindung des System-Panels unter `/admin/system/store` |
| `core:plugins-manage` | Ja (Privilegiert) | Installation, atomares Upgrade, Rollback, globale Aktivierung und Deinstallation |
| `GET /api/v3/admin/system/updates/check` | Optional | Anzeige des Core-Update-Status mit Link zur Wartungsseite (`/admin/system/maintenance`) |

## Schnellstart

```bash
npm install
npm run lint
npm test
npm run build
```

## Dokumentation

Die vollständige Dokumentation liegt direkt in diesem Repository unter [`docs/`](docs/):

1. [01 – Überblick](docs/01-ueberblick.md)
2. [02 – Nutzer Dokumentation](docs/02-nutzer-dokumentation.md)
3. [03 – Administration](docs/03-administration.md)
4. [04 – Entwicklung](docs/04-entwicklung.md)

## Transparenzhinweis zur Entwicklung

Dieses Repository wurde maßgeblich mit Unterstützung von KI-Werkzeugen entworfen und entwickelt. Der Quellcode wurde bisher nicht vollständig manuell Zeile für Zeile durch Menschen auditiert. Bitte prüfe sicherheitskritische Konfigurationen vor dem produktiven Einsatz und melde Fehler oder Sicherheitslücken gerne als GitHub Issue.

## Lizenz

Veröffentlicht unter der **GNU Affero General Public License v3.0 (AGPL-3.0)** – siehe [`LICENSE`](LICENSE).
