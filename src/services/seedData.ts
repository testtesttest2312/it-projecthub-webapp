import type { ProjectDto, TaskDto, TenantDto, UserDto } from '../types/dto';

export interface StoredUserRecord extends UserDto {
  password: string;
}

export interface SeedDatabaseState {
  tenants: TenantDto[];
  users: StoredUserRecord[];
  projects: ProjectDto[];
  tasks: TaskDto[];
}

export function createSeedData(): SeedDatabaseState {
  const tenants: TenantDto[] = [
    {
      id: 'tenant-nexum',
      name: 'Nexum IT-Solutions GmbH',
      domain: 'nexum-it.de',
      createdAt: '2025-01-15T08:00:00.000Z',
    },
    {
      id: 'tenant-alpencloud',
      name: 'AlpenCloud Systems AG',
      domain: 'alpencloud.de',
      createdAt: '2025-03-01T08:00:00.000Z',
    },
  ];

  // 1 Admin, 2 Projektleiter:innen, 4 Mitarbeitende
  const users: StoredUserRecord[] = [
    {
      id: 'usr-admin-1',
      tenantId: 'tenant-nexum',
      fullName: 'Dr. Stefan Weber',
      email: 'admin@it-projecthub.de',
      username: 's.weber',
      password: 'demo1234',
      role: 'ADMIN',
      active: true,
      jobTitle: 'IT-Operations & Governance Lead',
      createdAt: '2025-01-15T09:00:00.000Z',
    },
    {
      id: 'usr-pm-1',
      tenantId: 'tenant-nexum',
      fullName: 'Katrin Hoffmann',
      email: 'k.hoffmann@it-projecthub.de',
      username: 'k.hoffmann',
      password: 'demo1234',
      role: 'PROJECT_MANAGER',
      active: true,
      jobTitle: 'Senior Projektleiterin Cloud & ERP',
      createdAt: '2025-01-20T09:00:00.000Z',
    },
    {
      id: 'usr-pm-2',
      tenantId: 'tenant-nexum',
      fullName: 'Markus Lindner',
      email: 'm.lindner@it-projecthub.de',
      username: 'm.lindner',
      password: 'demo1234',
      role: 'PROJECT_MANAGER',
      active: true,
      jobTitle: 'Projektleiter Security & IAM',
      createdAt: '2025-01-22T09:00:00.000Z',
    },
    {
      id: 'usr-emp-1',
      tenantId: 'tenant-nexum',
      fullName: 'Lena Fischer',
      email: 'l.fischer@it-projecthub.de',
      username: 'l.fischer',
      password: 'demo1234',
      role: 'EMPLOYEE',
      active: true,
      jobTitle: 'Senior Backend-Entwicklerin (Java / Spring)',
      createdAt: '2025-02-01T09:00:00.000Z',
    },
    {
      id: 'usr-emp-2',
      tenantId: 'tenant-nexum',
      fullName: 'Jonas Becker',
      email: 'j.becker@it-projecthub.de',
      username: 'j.becker',
      password: 'demo1234',
      role: 'EMPLOYEE',
      active: true,
      jobTitle: 'Cloud & DevOps Engineer',
      createdAt: '2025-02-05T09:00:00.000Z',
    },
    {
      id: 'usr-emp-3',
      tenantId: 'tenant-nexum',
      fullName: 'Sarah Wagner',
      email: 's.wagner@it-projecthub.de',
      username: 's.wagner',
      password: 'demo1234',
      role: 'EMPLOYEE',
      active: true,
      jobTitle: 'Frontend-Architektin (React / TypeScript)',
      createdAt: '2025-02-10T09:00:00.000Z',
    },
    {
      id: 'usr-emp-4',
      tenantId: 'tenant-nexum',
      fullName: 'Tim Neumann',
      email: 't.neumann@it-projecthub.de',
      username: 't.neumann',
      password: 'demo1234',
      role: 'EMPLOYEE',
      active: true,
      jobTitle: 'IAM & Network Security Specialist',
      createdAt: '2025-02-14T09:00:00.000Z',
    },
  ];

  // 3 Kundenprojekte (davon 1 archiviert)
  const projects: ProjectDto[] = [
    {
      id: 'prj-erp-cloud',
      tenantId: 'tenant-nexum',
      title: 'Cloud-Migration & ERP-Anbindung',
      description:
        'Migration der produktiven Warenwirtschaft und Finanzbuchhaltung auf eine hochverfügbare Kubernetes-Plattform inklusive Schnittstellen-Refactoring.',
      customerName: 'Südwest Logistik AG',
      status: 'AKTIV',
      managerId: 'usr-pm-1',
      memberIds: ['usr-emp-1', 'usr-emp-2', 'usr-emp-3'],
      startDate: '2026-09-01',
      targetDate: '2027-02-28',
      createdAt: '2026-08-20T10:00:00.000Z',
      updatedAt: '2026-12-10T14:30:00.000Z',
    },
    {
      id: 'prj-zero-trust',
      tenantId: 'tenant-nexum',
      title: 'Zero-Trust Identity & SSO Rollout',
      description:
        'Einführung von OIDC/SAML2 Single Sign-On, Hardware-MFA und rollenbasierter Zugriffskontrolle für 650 interne und externe Arbeitsplätze.',
      customerName: 'RheinMain MedTech GmbH',
      status: 'AKTIV',
      managerId: 'usr-pm-2',
      memberIds: ['usr-emp-1', 'usr-emp-4'],
      startDate: '2026-10-15',
      targetDate: '2027-03-15',
      createdAt: '2026-10-02T11:15:00.000Z',
      updatedAt: '2026-12-12T09:45:00.000Z',
    },
    {
      id: 'prj-legacy-api',
      tenantId: 'tenant-nexum',
      title: 'Legacy-Portal Ablösung & API-Gateway',
      description:
        'Ablösung des monolithischen Kundenportals durch ein modulares React-Frontend und ein zentrales Spring Cloud API-Gateway mit OAuth2.',
      customerName: 'Nordhafen Spedition GmbH',
      status: 'ARCHIVIERT',
      managerId: 'usr-pm-1',
      memberIds: ['usr-emp-2', 'usr-emp-3'],
      startDate: '2026-01-10',
      targetDate: '2026-08-31',
      createdAt: '2026-01-05T08:30:00.000Z',
      updatedAt: '2026-09-03T16:00:00.000Z',
    },
  ];

  // Mehrere Aufgaben in unterschiedlichen Status
  const tasks: TaskDto[] = [
    // Projekt 1: Cloud-Migration & ERP-Anbindung (6 Aufgaben: 2 Erledigt, 2 In Bearbeitung, 2 Offen)
    {
      id: 'tsk-101',
      tenantId: 'tenant-nexum',
      projectId: 'prj-erp-cloud',
      title: 'PostgreSQL-Cluster mit Point-in-Time-Recovery aufsetzen',
      description:
        'Bereitstellung des verwalteten Datenbankclusters in Frankfurt inklusive automatisierter täglicher Snapshots und Failover-Test.',
      priority: 'HOCH',
      status: 'ERLEDIGT',
      dueDate: '2026-11-15',
      assigneeId: 'usr-emp-2',
      createdById: 'usr-pm-1',
      createdAt: '2026-09-10T08:00:00.000Z',
      updatedAt: '2026-11-12T15:20:00.000Z',
    },
    {
      id: 'tsk-102',
      tenantId: 'tenant-nexum',
      projectId: 'prj-erp-cloud',
      title: 'REST-Adapter für DATEV-Buchungsexport implementieren',
      description:
        'Asynchroner Export-Service in Spring Boot mit idempotenter Auftragsverarbeitung und Fehlerprotokollierung.',
      priority: 'KRITISCH',
      status: 'ERLEDIGT',
      dueDate: '2026-11-30',
      assigneeId: 'usr-emp-1',
      createdById: 'usr-pm-1',
      createdAt: '2026-09-18T10:30:00.000Z',
      updatedAt: '2026-11-28T17:10:00.000Z',
    },
    {
      id: 'tsk-103',
      tenantId: 'tenant-nexum',
      projectId: 'prj-erp-cloud',
      title: 'Mandantentrennung im Beleg-Upload-Service testen',
      description:
        'Automatisierte Integrationstests für tenantId-Isolation über alle Storage-Buckets und API-Endpunkte hinweg.',
      priority: 'KRITISCH',
      status: 'IN_BEARBEITUNG',
      dueDate: '2026-12-22',
      assigneeId: 'usr-emp-1',
      createdById: 'usr-pm-1',
      createdAt: '2026-11-05T09:15:00.000Z',
      updatedAt: '2026-12-12T11:00:00.000Z',
    },
    {
      id: 'tsk-104',
      tenantId: 'tenant-nexum',
      projectId: 'prj-erp-cloud',
      title: 'Lagerbestand-Dashboard mit Live-Filterung umsetzen',
      description:
        'Tabellarische Bestandsansicht mit CSV-Export, Sortierung nach Lagerort und Schwellenwert-Warnungen.',
      priority: 'MITTEL',
      status: 'IN_BEARBEITUNG',
      dueDate: '2026-12-28',
      assigneeId: 'usr-emp-3',
      createdById: 'usr-pm-1',
      createdAt: '2026-11-12T13:00:00.000Z',
      updatedAt: '2026-12-14T10:05:00.000Z',
    },
    {
      id: 'tsk-105',
      tenantId: 'tenant-nexum',
      projectId: 'prj-erp-cloud',
      title: 'Lasttest für Jahresabschluss-Batchlauf durchführen',
      description:
        'Simulation von 50.000 Buchungssätzen pro Stunde unter produktionsnahen Netzwerkbedingungen.',
      priority: 'HOCH',
      status: 'OFFEN',
      dueDate: '2027-01-12',
      assigneeId: 'usr-emp-2',
      createdById: 'usr-pm-1',
      createdAt: '2026-12-01T08:45:00.000Z',
      updatedAt: '2026-12-01T08:45:00.000Z',
    },
    {
      id: 'tsk-106',
      tenantId: 'tenant-nexum',
      projectId: 'prj-erp-cloud',
      title: 'Schulungsunterlagen für Key-User finalisieren',
      description:
        'Praxisleitfaden für die Buchhaltungsabteilung inklusive Checkliste für den Go-Live-Tag.',
      priority: 'NIEDRIG',
      status: 'OFFEN',
      dueDate: '2027-01-25',
      assigneeId: 'usr-emp-3',
      createdById: 'usr-emp-3',
      createdAt: '2026-12-04T14:00:00.000Z',
      updatedAt: '2026-12-04T14:00:00.000Z',
    },

    // Projekt 2: Zero-Trust Identity & SSO Rollout (4 Aufgaben)
    {
      id: 'tsk-201',
      tenantId: 'tenant-nexum',
      projectId: 'prj-zero-trust',
      title: 'Keycloak-Realm und Active-Directory-Föderation einrichten',
      description:
        'Anbindung des bestehenden LDAP-Verzeichnisses via LDAPS inklusive Gruppen-Synchronisation für Fachabteilungen.',
      priority: 'KRITISCH',
      status: 'ERLEDIGT',
      dueDate: '2026-11-20',
      assigneeId: 'usr-emp-4',
      createdById: 'usr-pm-2',
      createdAt: '2026-10-20T09:00:00.000Z',
      updatedAt: '2026-11-19T16:45:00.000Z',
    },
    {
      id: 'tsk-202',
      tenantId: 'tenant-nexum',
      projectId: 'prj-zero-trust',
      title: 'Spring Security Resource-Server für Klinik-Apps konfigurieren',
      description:
        'JWT-Signaturprüfung und feingranulare RBAC-Scopes für das Patienten- und Geräteportal.',
      priority: 'HOCH',
      status: 'IN_BEARBEITUNG',
      dueDate: '2026-12-20',
      assigneeId: 'usr-emp-1',
      createdById: 'usr-pm-2',
      createdAt: '2026-11-10T10:20:00.000Z',
      updatedAt: '2026-12-13T09:30:00.000Z',
    },
    {
      id: 'tsk-203',
      tenantId: 'tenant-nexum',
      projectId: 'prj-zero-trust',
      title: 'FIDO2-Hardware-Token-Rollout für Pilotgruppe vorbereiten',
      description:
        'Ausgabe und Registrierung von 40 Security-Keys für die IT-Administration und Geschäftsführung.',
      priority: 'HOCH',
      status: 'OFFEN',
      dueDate: '2027-01-08',
      assigneeId: 'usr-emp-4',
      createdById: 'usr-pm-2',
      createdAt: '2026-12-02T11:00:00.000Z',
      updatedAt: '2026-12-02T11:00:00.000Z',
    },
    {
      id: 'tsk-204',
      tenantId: 'tenant-nexum',
      projectId: 'prj-zero-trust',
      title: 'Notfall-Break-Glass-Zugang dokumentieren',
      description:
        'Revisionssicheres Verfahren für den physischen Notfallzugriff bei Ausfall des Identity-Providers.',
      priority: 'MITTEL',
      status: 'OFFEN',
      dueDate: '2027-01-19',
      assigneeId: 'usr-emp-1',
      createdById: 'usr-emp-1',
      createdAt: '2026-12-08T15:10:00.000Z',
      updatedAt: '2026-12-08T15:10:00.000Z',
    },

    // Projekt 3: Legacy-Portal Ablösung & API-Gateway (ARCHIVIERT - alle 3 Aufgaben erledigt)
    {
      id: 'tsk-301',
      tenantId: 'tenant-nexum',
      projectId: 'prj-legacy-api',
      title: 'Routing-Regeln und Rate-Limiting im API-Gateway definieren',
      description:
        'Konfiguration der Gateway-Routen sowie Schutzmechanismen gegen Lastspitzen auf öffentlichen Sendungsverfolgungs-Endpunkten.',
      priority: 'HOCH',
      status: 'ERLEDIGT',
      dueDate: '2026-06-15',
      assigneeId: 'usr-emp-2',
      createdById: 'usr-pm-1',
      createdAt: '2026-02-01T08:00:00.000Z',
      updatedAt: '2026-06-14T17:00:00.000Z',
    },
    {
      id: 'tsk-302',
      tenantId: 'tenant-nexum',
      projectId: 'prj-legacy-api',
      title: 'Sendungsstatus-Übersicht in React barrierefrei umsetzen',
      description:
        'Umsetzung nach WCAG 2.1 AA inklusive Tastaturnavigation und druckoptimierter Lieferscheinansicht.',
      priority: 'MITTEL',
      status: 'ERLEDIGT',
      dueDate: '2026-07-20',
      assigneeId: 'usr-emp-3',
      createdById: 'usr-pm-1',
      createdAt: '2026-03-10T09:30:00.000Z',
      updatedAt: '2026-07-18T14:20:00.000Z',
    },
    {
      id: 'tsk-303',
      tenantId: 'tenant-nexum',
      projectId: 'prj-legacy-api',
      title: 'Abnahmeprotokoll und Betriebsübergabe an Kunden-IT',
      description:
        'Finale Übergabe der Betriebshandbücher, Runbooks und Monitoring-Dashboards.',
      priority: 'NIEDRIG',
      status: 'ERLEDIGT',
      dueDate: '2026-08-28',
      assigneeId: 'usr-emp-2',
      createdById: 'usr-pm-1',
      createdAt: '2026-08-01T10:00:00.000Z',
      updatedAt: '2026-08-28T16:30:00.000Z',
    },
  ];

  return {
    tenants,
    users,
    projects,
    tasks,
  };
}
