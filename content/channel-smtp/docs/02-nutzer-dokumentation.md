---
title: "Nutzer Dokumentation"
description: "Wie Benachrichtigungen und Einladungen aus SidelineOS per E-Mail ankommen und wie du dein Postfach darauf abstimmst."
section: nutzer
order: 20
pluginId: "channel-smtp"
category: "core"
audience:
  - user
---

# E-Mail (SMTP) – Nutzer Dokumentation

Dieses Modul arbeitet für Mitglieder, Trainer und Spieler unsichtbar im Hintergrund. Sobald dein Systemadministrator den E-Mail-Versand aktiviert hat, erhältst du wichtige Meldungen aus SidelineOS nicht nur im In-App-Posteingang, sondern zusätzlich direkt in dein E-Mail-Postfach.

## Wann erhältst du E-Mails aus SidelineOS?

- **Einladungen in Spaces:** Wenn dich ein Space-Admin in einen Verein, eine Abteilung, ein Team oder eine Unit einlädt.
- **Dringende Hinweise & Terminänderungen:** Beispielsweise verschobene Trainings, Spielabsagen oder neue Rückmeldeanfragen aus der Anwesenheits- oder Kalenderverwaltung.
- **Aktive Fach-Benachrichtigungen:** Neue freigegebene Spielvideos, Playbooks oder Systemhinweise, sofern der jeweilige Bereich Benachrichtigungen über den E-Mail-Kanal auslöst.

## Deine Einstellungen im Benutzerkonto

1. **E-Mail-Adresse prüfen:** SidelineOS sendet E-Mails immer an die in deinem Profil unter **Kontoeinstellungen** hinterlegte E-Mail-Adresse. Ist dort keine gültige Adresse eingetragen, wird der E-Mail-Versand für dein Konto übersprungen.
2. **Sprache der E-Mails:** Die E-Mails erscheinen automatisch in deiner im Konto gewählten Sprache (**Deutsch** oder **Englisch**).
3. **Direktlinks:** Enthält eine Benachrichtigung einen Link (z. B. zu einem Termin, einer Einladung oder einem Space), führt er dich direkt an die richtige Stelle in SidelineOS.

## Häufige Fragen (FAQ)

### Ich bekomme keine E-Mails — woran kann das liegen?
- Prüfe zunächst deinen **Spam- oder Junk-Ordner** und füge die Absenderadresse deiner SidelineOS-Instanz zu deinen Kontakten hinzu.
- Kontrolliere in deinen Kontoeinstellungen, ob deine E-Mail-Adresse korrekt geschrieben ist.
- Besteht das Problem weiterhin, wende dich an den Systemadministrator deiner Instanz — dieser kann unter `/admin/system/smtp` direkt eine Test-E-Mail und das Zustellungsprotokoll prüfen.

### Warum sind die E-Mails im schlichten Textformat (Plaintext)?
Plaintext-E-Mails laden ohne externe Bilder oder Tracking-Pixel, sind auf jedem Smartphone und Desktop sofort lesbar und landen deutlich seltener in strengen Spam-Filtern von Vereinen oder Arbeitgebern.
