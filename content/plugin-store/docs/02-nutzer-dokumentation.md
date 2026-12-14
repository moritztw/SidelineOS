---
title: "Nutzer Dokumentation"
description: "Wie global installierte Plugins im eigenen Space oder im persönlichen Bereich genutzt und aktiviert werden."
section: nutzer
order: 10
pluginId: "plugin-store"
category: "core"
audience:
  - user
  - admin
---

# Nutzer Dokumentation

Der **Plugin-Store** selbst richtet sich ausschließlich an Systemadministratoren. Dennoch bestimmt er mittelbar, welche Werkzeuge (z. B. Videoanalyse, Kalender, Anwesenheit, Playbook oder Theme-Packs) auf deiner SidelineOS-Instanz zur Verfügung stehen.

## Wie stehen Plugins für meinen Space bereit?

1. **Systemweite Bereitstellung (Sysadmin):** Ein Systemadministrator installiert ein Plugin im Plugin-Store und schaltet es global frei.
2. **Aktivierung im Space (Space-Admin):** Sobald ein Plugin global aktiv ist, steht es automatisch allen Spaces zur Verfügung. Als **Space-Admin** kannst du in den Space-Einstellungen (`/spaces/:spaceId/settings`) selbst entscheiden, welche Module für dein Team, deine Abteilung oder deinen Verein eingeschaltet sind.
3. **Persönliche Nutzung („Mein Bereich“):** Plugins mit persönlichem Scope (`user`) können von jedem Nutzer direkt im eigenen Konto aktiviert und genutzt werden – unabhängig von einzelnen Vereinen oder Teams.

## Häufige Fragen (FAQ)

### Ich sehe ein gewünschtes Modul nicht in meinem Space – woran liegt das?
Prüfe zuerst als Space-Admin unter **Space-Einstellungen → Module**, ob das Modul bereits eingeschaltet ist. Fehlt es dort komplett, ist es auf der Instanz noch nicht im Plugin-Store installiert oder global deaktiviert – wende dich in diesem Fall an deinen Systemadministrator.

### Warum können Space-Admins keine eigenen `.tar.gz`-Archive hochladen?
Plugins führen serverseitigen Code aus und können eigene Datenbank-Schemata anlegen. Aus Sicherheitsgründen dürfen ausschließlich Systemadministratoren neue Plugins installieren, aktualisieren oder entfernen.

### Bleiben meine Daten erhalten, wenn ein Plugin aktualisiert wird?
Ja. Updates über den Plugin-Store ersetzen ausschließlich den Plugin-Code und wenden additive Datenbank-Migrationen an. Bestehende Inhalte in Spaces oder persönlichen Bereichen bleiben unverändert erhalten.
