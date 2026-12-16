# IT-ProjectHub – Webbasierte Projekt- und Aufgabenverwaltung

**IT-ProjectHub** ist eine mandantenfähige, webbasierte Anwendung für ein mittelständisches IT-Dienstleistungsunternehmen zur Verwaltung von Projekten, Teamzuordnungen und Aufgabenstatus. Die Anwendung wurde im Rahmen der Fallstudie im Modul *Programmierung von Web-Anwendungen – webbasierte betriebliche Informationssysteme (DLBITOWAWBI01)* entwickelt.

---

## Funktionsumfang & Rollenkonzept (RBAC)

Die Anwendung trennt Zuständigkeiten über ein rollenbasiertes Berechtigungskonzept:

* **Administrator:in (`ADMIN`)**
  * Anlegen, Bearbeiten und Deaktivieren von Benutzerkonten
  * Zuweisung von Rollen (`ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE`) und Mandanten (`tenantId`)
* **Projektleiter:in (`PROJECT_MANAGER`)**
  * Erstellen, Bearbeiten und Archivieren von Kundenprojekten
  * Zuordnen und Entfernen von Mitarbeitenden zu Projekten
  * Einsicht in den dynamisch berechneten Projektfortschritt sowie Verwaltung aller Aufgaben in eigenen Projekten
* **Mitarbeitende (`EMPLOYEE`)**
  * Einsicht ausschließlich in persönlich zugewiesene Projekte
  * Erstellen und Bearbeiten von Aufgaben sowie Steuerung des Status-Workflows (`OFFEN` → `IN_BEARBEITUNG` → `ERLEDIGT`) über Kanban-Board oder Tabellenansicht

---

## Technologiestack & Architektur

Die Anwendung folgt einer Schichtenarchitektur mit klarer Trennung zwischen Client-Frontend und REST-Schnittstelle:

* **Frontend:** React, TypeScript, Vite, Tailwind CSS (komponentenbasierte Architektur mit gekapselter Service-Schicht unter `src/services/`)
* **Backend (in Vorbereitung unter `/backend`):** Java, Spring Boot (Spring Web / REST, Spring Security, Spring Data JPA / Hibernate)
* **Datenhaltung:** Persistente Speicherung (aktuell im Prototyp über eine abstrahierte `localStorage`-Persistenzschicht mit Initial-Seed-Daten, ausgelegt für die Anbindung an eine relationale Datenbank über JPA)

---

## Lokale Ausführung (Frontend)

### Voraussetzungen
* Node.js (Version 18 oder neuer)
* npm

### Installation & Start
```bash
# 1. Repository klonen
git clone [https://github.com/testtesttest2312/it-projecthub-webapp.git](https://github.com/testtesttest2312/it-projecthub-webapp.git)
cd it-projecthub-webapp

# 2. Abhängigkeiten installieren
npm install

# 3. Entwicklungsserver starten
npm run dev
