<p align="center">
  <img src="docs/assets/sidelineos-logo.svg" alt="SidelineOS Logo" width="140" />
</p>

# SidelineOS – E-Mail (SMTP)

> Teil des **[SidelineOS-Ökosystems](https://github.com/moritztw/SidelineOS)** · Kategorie: **`core`** · SDK: **`v3.0`**

Eigenständiges Notification-Channel-Plugin (`channel-smtp`) für **SidelineOS-Core `>= 0.3.0`**. Es versendet Einladungen, Terminhinweise und dringende Space-Benachrichtigungen zuverlässig über deinen eigenen SMTP-Server – inklusive AES-256-GCM-verschlüsselter Zugangsdaten, lokalisierter Plaintext-E-Mails (`de`/`en`) und integrierter Versanddiagnose.

---

## Zielgruppen

- **Trainer & Spieler:** Erhalten Einladungen, kurzfristige Spieländerungen und wichtige Hinweise aus ihren Spaces zuverlässig direkt ins E-Mail-Postfach in ihrer gewählten Sprache.
- **Space- & Vereins-Admins:** Nutzen den konfigurierten E-Mail-Kanal automatisch für Einladungslinks und Space-Mitteilungen, ohne sich um Mailserver-Details kümmern zu müssen.
- **System-Admins / Entwickler:** Konfigurieren SMTP zentral unter `/admin/system/smtp` (Passwort Write-Only, Verbindungstest, Test-E-Mail, Zustellungsprotokoll) und halten `nodemailer` sauber außerhalb des Cores.

## Abhängigkeiten & Schnittstellen

### Abhängigkeiten
| Abhängigkeit | Version / Typ | Pflicht | Beschreibung |
|---|---|---|---|
| `SidelineOS-core` | `>= 0.3.0` | Ja | Basis-Laufzeit, Unified Space Model & Notification-Dispatcher |
| `@sidelineos/plugin-sdk` | `^3.0.0` | Ja | SDK-v3.0-Vertrag (`notifications:channel` & `ui:system-panel`) |
| `nodemailer` | `^10.6.1` | Ja | Gebündelter SMTP-Client (ohne Core-Abhängigkeit) |

### Bereitgestellte Endpunkte & Erweiterungspunkte (Ausgehend)
| Typ | Pfad / Slot / URI | Beschreibung |
|---|---|---|
| Notification-Channel | `channelId: "email"` (`notifications:channel`) | Zustellung von `NotificationDispatchEvent` (inkl. `spaceId` & DE/EN-Templates) per SMTP |
| API (`system`) | `/api/v3/plugins/channel-smtp/system/*` | Konfiguration (`GET/PUT /config`), Verbindungstest (`POST /verify`), Test-E-Mail (`POST /test`), Protokoll (`GET /logs`) |
| Settings-Panel (`system`) | `/admin/system/smtp` | System-Konfigurationsformular mit Diagnose-Rückmeldung und Zustellungsprotokoll |

### Genutzte Core- & Plugin-Schnittstellen (Eingehend)
| Capability / Hook | Pflicht | Zweck |
|---|---|---|
| `db:plugin-schema` | Ja | Eigenes Schema `plugin_channel_smtp` (`smtp_config`, `smtp_delivery_log`) |
| `notifications:channel` | Ja | Registrierung im zentralen Notification-Dispatcher des Cores |
| `ui:system-panel` | Ja | Einbindung des System-Admin-Panels `smtp-config` |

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
