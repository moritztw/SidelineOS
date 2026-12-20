<p align="center">
  <img src="docs/assets/sidelineos-logo.svg" alt="SidelineOS Logo" width="140" />
</p>

# SidelineOS – Template-Referenz (`templateplugin`)

> Teil des **[SidelineOS-Ökosystems](https://github.com/moritztw/SidelineOS)** · Kategorie: **`dev`** · SDK: **`v3.0`**

Minimales Full-Stack-Referenztemplate für neue Module in **SidelineOS Core `v0.3.0`** (`@sidelineos/plugin-sdk` `v3.0`). Es bündelt die verbindlichen Muster für das Unified Space Model (`user` & `space`), isolierte PostgreSQL-Schemas, Principal-Freigaben (`ctx.grants`), DSGVO-Kennzahlen (`ctx.metrics`), das 2-Säulen-Entity-System (`EntityEmbed`, Presets, Anhänge), globale Suche (`⌘K`) und den Docs-as-Code-Standard.

---

## Zielgruppen

- **Trainer & Spieler:** Minimale Notiz- und Kontextansicht zum Kennenlernen von Bereichen, Freigaben und Lesemodus.
- **Space- & Vereins-Admins:** Referenz für sichere Berechtigungsdeklarationen (Least Privilege) und Read-Only-/Lock-Verhalten ohne privilegierte Capabilities.
- **System-Admins / Entwickler:** Direkt klonbare Full-Stack-Vorlage (Client, Server, SQL-Migrationen, Tests, USTAR-Release-Workflow, Docs-Sync) für neue Fach-, System- oder Headless-Module.

## Abhängigkeiten & Schnittstellen

### Abhängigkeiten
| Abhängigkeit | Version / Typ | Pflicht | Beschreibung |
| :--- | :--- | :--- | :--- |
| `SidelineOS-core` | `>= 0.3.0` | Ja | Basis-Laufzeit, Unified Space Model & `/api/v3/*`-Gateway |
| `@sidelineos/plugin-sdk` | `3.0` *(ImportMap / `src/sdk.d.ts`)* | Ja | Laufzeit-SDK über Core-ImportMap; lokale Typen in `src/sdk.d.ts` |
| `react` / `react-dom` | `>= 19.0.0` *(Core-External)* | Ja | Vom Core als Browser-Singleton über ImportMap bereitgestellt |

### Bereitgestellte Endpunkte & Erweiterungspunkte (Ausgehend)
| Typ | Pfad / Slot / URI | Beschreibung |
| :--- | :--- | :--- |
| API (`user`) | `/api/v3/plugins/templateplugin/me/*` | Persönliche Status-, Notiz- & Freigabe-API |
| API (`space`) | `/api/v3/plugins/templateplugin/spaces/:spaceId/*` | Bereichs-Status-, Notiz- & Freigabe-API |
| Entity-URI | `sideline://templateplugin/note/<id>` | Deep-Link-Ziel & pickbares/einbettbares Item (`chip`, `card`, `embed`) |
| Preset-URI | `sideline://templateplugin/preset/latest-note` | Dynamisches Startseiten-Preset (`space`, `viewer`, `pin_creator`, `member`) |
| Suche (`⌘K`) | `searchEntities` | Globale Schnellsuche über eigene und geteilte Notizen (max. 10 Treffer) |

### Genutzte Core- & Plugin-Schnittstellen (Eingehend)
| Capability / Hook | Pflicht | Zweck |
| :--- | :--- | :--- |
| `db:plugin-schema` | Ja | Isoliertes Schema `plugin_templateplugin` mit vorwärtskompatibler Migration |
| `grants:manage` | Ja | Lesende Principal-Freigaben (`user:*`, `space:*`, `space-role:*`) via `ctx.grants` |
| `metrics:emit` | Ja | DSGVO-konforme Tageszähler (`ctx.metrics.increment`) |
| `ui:entity-embed` | Ja | Eigene `EntityEmbed`-Komponente für Items & Presets (Säule 1) |
| `ctx.renderEntityAttachments` | Optional | Universeller Anhangs-Bereich in der Notiz-Detailansicht |

## Schnellstart

```bash
npm install
npm run lint
npm test
npm run build
npm run dev          # Lokale Host-Vorschau auf http://localhost:3000
npm run pack:plugin  # Release-Tarball -> build-release/templateplugin.tar.gz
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
