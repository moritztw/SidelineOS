<p align="center">
  <img src="./docs/assets/sidelineos-logo.svg" alt="SidelineOS Logo" width="140" />
</p>

# SidelineOS

> **Von Coaches für Coaches** – Modulares Open-Source-Ökosystem für Coaching, Taktik, Videoanalyse und Team-Organisation (SDK `v3.0`).

---

## Architektur & Ökosystem

SidelineOS besteht aus einem schlanken Kern (`SidelineOS-core`) und eigenständigen, über das Plugin-SDK (`@sidelineos/plugin-sdk`) angebundenen Fachmodulen:

| Modul | Repository | Kategorie | Beschreibung |
|---|---|---|---|
| **SidelineOS Core** | [`moritztw/SidelineOS-core`](https://github.com/moritztw/SidelineOS-core) | `core` | Basis-Laufzeit, Auth & Unified Space Model |
| **Videoanalyse** | [`moritztw/SidelineOS-video`](https://github.com/moritztw/SidelineOS-video) | `tactics` | Tagging, Cutups & Video-Feedback |
| **Playbook** | [`moritztw/SidelineOS-playbook`](https://github.com/moritztw/SidelineOS-playbook) | `tactics` | Spielzüge, Formationen & Druckbögen |
| **Anwesenheit** | [`moritztw/SidelineOS-attendance`](https://github.com/moritztw/SidelineOS-attendance) | `organisation` | Trainings- & Spieltagsplanung |

## Zentrale Dokumentation (`content/`)

Die Dokumentation aller Module wird nach dem **[Docs-as-Code-Standard](docs/docs-as-code-standard.md)** dezentral in den jeweiligen Repositories gepflegt und automatisiert in dieses Repository (`content/<slug>/`) synchronisiert.

## Lizenz

Veröffentlicht unter der **GNU Affero General Public License v3.0 (AGPL-3.0)** – siehe [`LICENSE`](LICENSE).
