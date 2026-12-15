<p align="center">
  <img src="docs/assets/sidelineos-logo.svg" alt="SidelineOS Logo" width="140" />
</p>

# SidelineOS – ThemePack

> Teil des **[SidelineOS-Ökosystems](https://github.com/moritztw/SidelineOS)** · Kategorie: **`core`** · SDK: **`v3.0`**

Kuratierte **Theme-Engine-2.0-Presets** (Hell, Dunkel, Glas, Editorial, Blueprint & High-Contrast) als sofort nutzbarer Offline-Grundstamm sowie ein sicherer **HTTPS-Theme-Katalog** zum dynamischen Nachladen neuer Themes ohne Plugin-Release. Jedes Theme wird streng auf alle 38 `--sl-*`-Tokens, Core-Schrift-Presets, SHA-256-Prüfsummen und WCAG-Kontraste validiert.

---

## Zielgruppen

- **Trainer & Spieler:** Persönliche Auswahl aus kontrastreichen Hell-, Dunkel- und Outdoor-Themes direkt in den eigenen Kontoeinstellungen.
- **Space- & Vereins-Admins:** Konsistente Darstellung mit automatischer Übernahme der jeweiligen Space-Akzentfarbe, ohne Nutzern ein Design aufzuzwingen.
- **System-Admins / Entwickler:** Zentrale Verwaltung und HTTPS-Synchronisation externer Theme-Kataloge (ETag/304, SSRF-Schutz, isolierter DB-Cache) sowie einfache Erweiterbarkeit über `themes/*.json` oder `SidelineOS-theme-catalog`.

## Abhängigkeiten & Schnittstellen

### Abhängigkeiten
| Abhängigkeit | Version / Typ | Pflicht | Beschreibung |
|---|---|---|---|
| `SidelineOS-core` | `>= 0.3.0` | Ja | Basis-Laufzeit, Theme Engine 2.0 & Unified Space Model |
| `@sidelineos/plugin-sdk` | `^3.0.0` | Ja | SDK-Vertrag (inkl. `listThemePresets`-Hook) |
| `SidelineOS-theme-catalog` | `schemaVersion: 1` | Nein | Offizieller statischer HTTPS-Theme-Katalog (Offline-Fallback jederzeit aktiv) |

### Bereitgestellte Endpunkte & Erweiterungspunkte (Ausgehend)
| Typ | Pfad / Slot / URI | Beschreibung |
|---|---|---|
| Theme-Adapter (`theme:presets`) | `listThemePresets({ db })` | Liefert eingebettete Offline-Themes + aktive Katalog-Themes an den Core |
| API (`system`) | `/api/v3/plugins/themepack/system/*` | Sysadmin-API für Katalog-Quellen, HTTPS-Sync & Theme-Freigabe |
| API (`public`) | `/api/v3/public/plugins/themepack/themes` | Öffentliche Lese-API aller aktiven Theme-Presets |
| Settings-Panel (`system`) | `/admin/system/theme-catalog` | System-Admin-Oberfläche „Theme-Katalog“ (`ui:system-panel`) |

### Genutzte Core- & Plugin-Schnittstellen (Eingehend)
| Capability / Hook | Pflicht | Zweck |
|---|---|---|
| `theme:presets` | Ja | Bereitstellung statischer & dynamischer Theme-Engine-2.0-Presets |
| `db:plugin-schema` | Ja | Eigenes Schema `plugin_themepack` für Katalog-Quellen & gecachte Themes |
| `ui:system-panel` | Ja | Registrierung des System-Admin-Panels unter `/admin/system/theme-catalog` |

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
