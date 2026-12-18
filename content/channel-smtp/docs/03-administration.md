---
title: "Administration"
description: "Installation, SMTP-Konfiguration, Verschlüsselung, Verbindungstests und Datenschutzhinweise für Systemadministratoren."
section: administration
order: 30
pluginId: "channel-smtp"
category: "core"
audience:
  - admin
---

# E-Mail (SMTP) – Administration

`SidelineOS-channel-smtp` wird global auf Systemebene betrieben und ausschließlich von Systemadministratoren (`istSysadmin === true`) unter `/admin/system/smtp` konfiguriert.

## 1. Installation & Aktivierung

### Option A: Automatisches Bootstrapping (`.env` in `SidelineOS-core`)
```env
CORE_BOOTSTRAP_PLUGINS=https://github.com/moritztw/SidelineOS-channel-smtp/releases/latest/download/channel-smtp.tar.gz
```

### Option B: Installation über den Plugin-Store oder Notfall-Admin
1. Im **Plugin-Store** (`/admin/system/plugin-store`) nach **E-Mail (SMTP)** (`channel-smtp`) suchen und installieren — oder das Release-Archiv `channel-smtp.tar.gz` unter `/admin/system/recovery` hochladen.
2. Das Plugin global aktivieren. **Es müssen keine privilegierten Capabilities freigegeben werden.**

## 2. Berechtigungen

| Permission | Typ | Zweck |
|---|---|---|
| `db:plugin-schema` | Standard | Eigenes Schema `plugin_channel_smtp` für Konfiguration & Zustellungsprotokoll |
| `notifications:channel` | Standard | Registrierung des Notification-Channels `email` im Core-Dispatcher |
| `ui:system-panel` | Standard | Bereitstellung des Admin-Panels `/admin/system/smtp` |

## 3. SMTP-Server konfigurieren (`/admin/system/smtp`)

1. **Server & Verbindung:**
   - **SMTP-Host:** Hostname oder IP ohne Protokoll/Port (z. B. `smtp.example.org`).
   - **Port & TLS:**
     - **Port `587` (empfohlen):** *Direktes TLS* **deaktiviert** lassen → automatisches `STARTTLS`-Upgrade.
     - **Port `465`:** *Direktes TLS* **aktivieren** → implizites TLS (`SMTPS`).
     - **Port `25`:** Nur für interne vertrauenswürdige Mail-Relays.
2. **Authentifizierung (Passwort Write-Only):**
   - Benutzername und SMTP-Passwort hinterlegen.
   - Das Passwort wird mit **AES-256-GCM** verschlüsselt gespeichert und **niemals** wieder im Klartext an den Browser ausgeliefert. Beim erneuten Speichern anderer Felder bleibt ein bestehendes Passwort erhalten, solange das Feld leer bleibt.
3. **Absenderprofil:**
   - Anzeigename (z. B. `SidelineOS`) und gültige Absenderadresse (z. B. `noreply@dein-verein.de`), die für SPF/DKIM/DMARC beim SMTP-Anbieter autorisiert ist.
4. **Aktivieren & Testen:**
   - Schalter **„SMTP-Benachrichtigungskanal aktivieren“** einschalten und speichern.
   - Mit **„Verbindung prüfen“** (`POST /verify`) den SMTP-Handshake und mit **„Test-E-Mail senden“** (`POST /test`) eine reale Zustellung an die E-Mail-Adresse deines eigenen Sysadmin-Kontos verifizieren.

## 4. Umgebungsvariablen & Verschlüsselung

| Variable | Pflicht | Beschreibung |
|---|---|---|
| `SMTP_ENCRYPTION_KEY` | Empfohlen | Eigener Schlüssel (mind. 16 Zeichen) für die HKDF-SHA256-Ableitung des AES-256-GCM-Keys von `password_enc`. |
| `SESSION_SECRET` | Fallback | Falls `SMTP_ENCRYPTION_KEY` nicht gesetzt ist, nutzt das Plugin automatisch `SESSION_SECRET` aus `SidelineOS-core`. |
| `APP_URL` | Empfohlen | Öffentliche Basis-URL der SidelineOS-Instanz (z. B. `https://sideline.verein.de`), um relative Links in E-Mails in klickbare URLs aufzulösen. |

> **Wichtig bei Schlüsselrotation:** Wenn `SMTP_ENCRYPTION_KEY` (oder der `SESSION_SECRET`-Fallback) geändert wird, muss das SMTP-Passwort unter `/admin/system/smtp` einmal neu eingegeben und gespeichert werden.

## 5. Datenschutz (DSGVO) & Backup

- **Datensparsamkeit:** Das Plugin speichert keine eigenen Benutzerprofile. Empfänger-E-Mails kommen erst zur Versandzeit aus dem Core-Event. In `smtp_delivery_log` werden lediglich kompakte Zusammenfassungen (erste Zieladresse + Anzahl, SMTP-Code, Latenz, optionale `space_id`) für die Fehlerdiagnose abgelegt.
- **Keine Geheimnisse in Logs:** Das konfigurierte SMTP-Passwort wird automatisch aus allen SMTP-Fehlertexten geschwärzt (`***`).
- **Backup & Upgrade:** Das Schema `plugin_channel_smtp` ist Teil des regulären PostgreSQL-Backups von SidelineOS. Upgrades von v1.x (SDK v2.0) auf v2.x (SDK v3.0) migrieren das Schema über `002_channel_smtp_v3_space_log.sql` vollständig verlustfrei.
