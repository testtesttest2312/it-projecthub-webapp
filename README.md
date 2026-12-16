# IT-ProjectHub

Mandantenfähiges Projekt- und Aufgabenmanagementsystem für mittelständische IT-Dienstleistungsunternehmen. Die Anwendung kombiniert ein komponentenbasiertes **React-Frontend** (`/src`) mit einem **Java-Spring-Boot-Backend** (`/backend`) inklusive rollenbasierter Zugriffskontrolle (RBAC), Kanban-Board, Tabellenansicht und Benutzerverwaltung.

---

## Inhaltsverzeichnis

1. [Architektur & Projektstruktur](#architektur--projektstruktur)
2. [Rollen & Berechtigungen (RBAC)](#rollen--berechtigungen-rbac)
3. [Lokaler Start (Backend & Frontend)](#lokaler-start-backend--frontend)
4. [Konfiguration über `.env.example`](#konfiguration-über-envexample)
5. [Backend-Tests ausführen](#backend-tests-ausführen)
6. [Seed-Daten & Demo-Zugänge](#seed-daten--demo-zugänge)

---

## Architektur & Projektstruktur

```text
.
├── src/                         # React + TypeScript Frontend (Vite & Tailwind CSS)
│   ├── components/              # Login, Dashboard, Projektdetail (Kanban & Tabelle), Benutzerverwaltung
│   ├── context/                 # AuthContext & ToastContext
│   ├── services/
│   │   ├── api.ts               # Zentrale API-Schicht (HTTP fetch -> http://localhost:8080/api + localStorage-Fallback)
│   │   └── seedData.ts          # Initiale Demo-Daten für den autarken Frontend-Modus
│   ├── types/dto.ts             # Typisierte JSON-DTOs
│   └── utils/labels.ts          # Deutsche Status-, Rollen- und Datumsformatierung
│
├── backend/                     # Java 21 / Spring Boot 3 Maven-Projekt
│   ├── pom.xml                  # Abhängigkeiten (Web, Data JPA, Security, Validation, H2, PostgreSQL, JJWT)
│   └── src/main/java/com/itprojecthub/backend/
│       ├── controller/          # REST-Controller unter /api/...
│       ├── service/             # Geschäftslogik, RBAC-Prüfungen & SeedDataService
│       ├── repository/          # Spring Data JPA Repositories (mandantenbezogene Abfragen)
│       ├── model/               # JPA-Entities (Tenant, AppUser, Project, Task)
│       ├── dto/                 # Request-/Response-Records & Bean Validation
│       ├── security/            # Spring Security, JWT-Filter, BCrypt & CORS
│       └── exception/           # Globales Exception-Handling (@RestControllerAdvice)
│
├── .env.example                 # Vorlage für Frontend-Umgebungsvariablen
└── package.json                 # Frontend-Skripte & Abhängigkeiten
```

### Kommunikation Frontend ↔ Backend

Die zentrale Service-Schicht `src/services/api.ts` sendet standardmäßig HTTP-`fetch`-Anfragen an `http://localhost:8080/api` (inklusive `Authorization: Bearer`, `X-Role` und `X-Tenant-Id`). Ist das Backend unter `http://localhost:8080` nicht erreichbar – oder wird `VITE_USE_MOCK=true` gesetzt –, fällt das Frontend automatisch auf die gekapselte `localStorage`-Persistenz zurück. Dadurch bleibt die Anwendung auch ohne laufenden Java-Server vollständig lauffähig.

---

## Rollen & Berechtigungen (RBAC)

Jeder Datensatz (`AppUser`, `Project`, `Task`) besitzt eine `tenantId` zur strikten Mandantentrennung. Innerhalb eines Mandanten gelten drei Rollen:

| Rolle | Bezeichnung | Berechtigungen |
| :--- | :--- | :--- |
| **`ADMIN`** | Administrator:in | Benutzerkonten im eigenen Mandanten anlegen, bearbeiten, aktivieren/deaktivieren und Rollen (`ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE`) zuweisen; Einsicht in alle Projekte des Mandanten und die Benutzerverwaltung (`/api/users`). |
| **`PROJECT_MANAGER`** | Projektleiter:in | Neue Kundenprojekte anlegen, bestehende Projekte bearbeiten und archivieren, Projektteams zuweisen/entfernen, Projektfortschritt einsehen und Aufgaben steuern. |
| **`EMPLOYEE`** | Mitarbeitende | Sieht ausschließlich Projekte, denen das Konto zugeordnet ist; kann in diesen Projekten Aufgaben anlegen, bearbeiten und den Status zwischen `OFFEN`, `IN_BEARBEITUNG` und `ERLEDIGT` wechseln. |

---

## Lokaler Start (Backend & Frontend)

### Voraussetzungen

- **Backend:** Java 21 (JDK 21+) und Apache Maven 3.9+
- **Frontend:** Node.js 20+ und npm

### 1. Java-Spring-Boot-Backend starten

Das Backend nutzt standardmäßig eine **H2-In-Memory-Datenbank** und startet mit initialisierten Demo-Daten unter `http://localhost:8080`:

```bash
cd backend
mvn spring-boot:run
```

> Die H2-Konsole ist bei lokalem Start unter `http://localhost:8080/h2-console` erreichbar (JDBC-URL: `jdbc:h2:mem:projecthub`, Benutzer: `sa`, Passwort: *leer*). In `backend/pom.xml` und `backend/src/main/resources/application.properties` ist zudem der Umstieg auf PostgreSQL vorbereitet.

### 2. React-Frontend starten

Öffne ein zweites Terminal im Hauptverzeichnis des Projekts:

```bash
npm install
npm run dev
```

Die Weboberfläche ist anschließend lokal erreichbar (standardmäßig über Vite unter `http://localhost:3000` bzw. `http://localhost:5173`). CORS ist im Backend für beide Ports freigegeben.

---

## Konfiguration über `.env.example`

Erstelle bei Bedarf eine `.env`-Datei auf Basis von `.env.example`:

```bash
cp .env.example .env
```

Relevante Variablen für das Frontend (`src/services/api.ts`):

| Variable | Standardwert | Beschreibung |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Basis-URL der Spring-Boot-REST-API. |
| `VITE_USE_MOCK` | `false` | Auf `true` setzen, um ohne Netzwerkabfrage direkt den `localStorage`-Modus zu verwenden. |

Optionale Umgebungsvariablen für das Backend (`backend/src/main/resources/application.properties`):

| Variable | Standardwert | Beschreibung |
| :--- | :--- | :--- |
| `JWT_SECRET` | *(dynamisch generiert)* | Optionaler Signaturschlüssel für JWT-Tokens. Bleibt die Variable leer, erzeugt der Server beim Start einen sicheren Schlüssel im Speicher. |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Erlaubte Frontend-Origins für CORS-Anfragen. |
| `DEMO_USER_PASSWORD` | `demo1234` | Initialpasswort der beim Start erzeugten Demo-Konten (wird per BCrypt gehasht gespeichert). |

---

## Backend-Tests ausführen

Die JUnit-5- und MockMvc-Tests im Verzeichnis `/backend/src/test` lassen sich mit Maven direkt ausführen:

```bash
cd backend
mvn test
```

Für reine Frontend-Prüfungen im Hauptverzeichnis stehen zudem zur Verfügung:

```bash
npm run lint    # TypeScript-Typprüfung (tsc --noEmit)
npm run build   # Produktions-Build des Frontends
```

---

## Seed-Daten & Demo-Zugänge

Beim ersten Start legt das System zwei Mandanten (`Nexum IT-Solutions GmbH`, `AlpenCloud Systems AG`), 7 Benutzerkonten (1 Admin, 2 Projektleiter:innen, 4 Mitarbeitende), 3 fiktive Kundenprojekte (davon 1 archiviert) sowie mehrere Aufgaben in den Status `OFFEN`, `IN_BEARBEITUNG` und `ERLEDIGT` an:

1. **Cloud-Migration & ERP-Anbindung** — *Südwest Logistik AG* (`AKTIV`)
2. **Zero-Trust Identity & SSO Rollout** — *RheinMain MedTech GmbH* (`AKTIV`)
3. **Legacy-Portal Ablösung & API-Gateway** — *Nordhafen Spedition GmbH* (`ARCHIVIERT`)

Auf der Login-Seite stehen **1-Klick-Demo-Login**-Buttons für alle drei Rollen (`ADMIN`, `PROJECT_MANAGER`, `EMPLOYEE`) bereit. Über das Profilmenü in der oberen Navigationsleiste lassen sich alle Daten jederzeit per **„Daten zurücksetzen“** auf den Ausgangszustand zurückstellen.
