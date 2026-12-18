---
title: "Überblick"
description: "Ausgehender E-Mail-Versand für SidelineOS-Benachrichtigungen und Einladungen über einen eigenen SMTP-Server."
section: ueberblick
order: 10
pluginId: "channel-smtp"
category: "core"
audience:
  - user
  - admin
  - developer
---

# E-Mail (SMTP) (`channel-smtp`) – Überblick

`SidelineOS-channel-smtp` ist das offizielle **Notification-Channel-Plugin** (`notifications:channel`) für **SidelineOS-Core ab v0.3.0** (`@sidelineos/plugin-sdk` v3.0). Es kapselt die gesamte E-Mail-Zustellung über `nodemailer` vollständig außerhalb des Cores und versendet System-, Space- und Einladungsbenachrichtigungen zuverlässig über deinen eigenen SMTP-Server.

## Kernfunktionen

- **Standard-Benachrichtigungskanal `email`:** Registriert den Kanal `email` (*E-Mail (SMTP)*) im zentralen Notification-Dispatcher des Cores. Alle Fachmodule (z. B. `org-admin`, `calendar`, `attendance`, `video`) können dadurch ohne eigene Mail-Logik E-Mails versenden.
- **Lokalisierte Plaintext-E-Mails (`de` / `en`):** Formatiert Benachrichtigungen automatisch in der bevorzugten Sprache jedes Empfängers (`preferredLocale`), kennzeichnet dringende Meldungen (`[Dringend]` / `[Urgent]`), löst relative SidelineOS-Links sicher über `APP_URL` auf und ergänzt bei Space-Benachrichtigungen die jeweilige `spaceId`.
- **Zentrale System-Verwaltung (`/admin/system/smtp`):** Übersichtliche Konfigurationsmaske für Host, Port-Vorlagen (`587 STARTTLS`, `465 SMTPS`, `25 Relay`), TLS-Modus, Benutzername, Write-Only-Passwort, Absenderprofil und Aktiv-Schalter.
- **Integrierte Verbindungs- & Versanddiagnose:** Direkter Verbindungstest (`POST /verify`), Test-E-Mail an das angemeldete Sysadmin-Konto (`POST /test`) inklusive SMTP-Antwortcode und Latenz sowie ein nachvollziehbares Zustellungsprotokoll.
- **Keine privilegierten Capabilities nötig:** Das Plugin arbeitet ausschließlich mit Standard-Berechtigungen (`db:plugin-schema`, `notifications:channel`, `ui:system-panel`) und verschlüsselt gespeicherte SMTP-Passwörter per AES-256-GCM.

## Abgrenzung zu Core & anderen Kanal-Plugins

| Zuständigkeit | `SidelineOS-core` | `SidelineOS-channel-smtp` | Weitere Channel-Plugins |
|---|---|---|---|
| In-App-Posteingang & Empfängerauflösung | Ja | Nein | Nein |
| Ausgehende E-Mail-Zustellung via SMTP | Nein | Ja (`channelId: "email"`) | Nein |
| Push / Matrix / Messenger-Bridges | Nein | Nein | Ja (parallel betreibbar) |

## Unterstützte Scopes & Voraussetzungen

- **Surface & Scope:** `headless` im Scope `global` (kein eigener Eintrag in der Endnutzer-Sidebar; Konfiguration unter `/admin/system/smtp`).
- **Mindestversion Core:** `SidelineOS-core >= 0.3.0` (`@sidelineos/plugin-sdk` `3.0`).
- **Externe Voraussetzung:** Erreichbarer SMTP-Server oder Mail-Relay (z. B. eigener Postfix, Mailcow, Brevo, Postmark, Hetzner Mail, Microsoft 365 / Google Workspace Relay).
