package com.itprojecthub.backend.service;

import com.itprojecthub.backend.dto.AuthSessionDto;
import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.model.Project;
import com.itprojecthub.backend.model.Role;
import com.itprojecthub.backend.model.Task;
import com.itprojecthub.backend.model.TaskPriority;
import com.itprojecthub.backend.model.TaskStatus;
import com.itprojecthub.backend.model.Tenant;
import com.itprojecthub.backend.repository.ProjectRepository;
import com.itprojecthub.backend.repository.TaskRepository;
import com.itprojecthub.backend.repository.TenantRepository;
import com.itprojecthub.backend.repository.UserRepository;
import com.itprojecthub.backend.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
public class SeedDataService {

    private final TenantRepository tenantRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;
    private final String demoPassword;

    public SeedDataService(
        TenantRepository tenantRepository,
        UserRepository userRepository,
        ProjectRepository projectRepository,
        TaskRepository taskRepository,
        PasswordEncoder passwordEncoder,
        AuthService authService,
        @Value("${app.seed.demo-password:demo1234}") String demoPassword
    ) {
        this.tenantRepository = tenantRepository;
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
        this.demoPassword = demoPassword;
    }

    @Transactional
    public void seedIfEmpty() {
        if (tenantRepository.count() == 0 && userRepository.count() == 0) {
            seedInitialData();
        }
    }

    @Transactional
    public AuthSessionDto resetDemoData(UserPrincipal principal) {
        taskRepository.deleteAllInBatch();
        projectRepository.deleteAll();
        projectRepository.flush();
        userRepository.deleteAllInBatch();
        tenantRepository.deleteAllInBatch();

        seedInitialData();

        if (principal == null) {
            return null;
        }

        AppUser target = userRepository.findById(principal.getId())
            .or(() -> userRepository.findFirstByRoleAndActiveTrueOrderByCreatedAtAsc(principal.getRole()))
            .orElseGet(() -> userRepository.findAll().get(0));

        return authService.buildSession(target);
    }

    private void seedInitialData() {
        Instant baseTime = Instant.parse("2026-01-15T09:00:00Z");
        String passwordHash = passwordEncoder.encode(demoPassword);

        // 2 Mandanten
        Tenant nexum = new Tenant(
            "tenant-nexum",
            "Nexum IT-Solutions GmbH",
            "nexum-it.de",
            baseTime
        );
        Tenant alpen = new Tenant(
            "tenant-alpencloud",
            "AlpenCloud Systems AG",
            "alpencloud.de",
            baseTime.plusSeconds(3600)
        );
        tenantRepository.saveAll(List.of(nexum, alpen));

        // 1 Admin, 2 Projektleiter:innen, 4 Mitarbeitende
        AppUser admin = new AppUser(
            "usr-admin-1",
            "tenant-nexum",
            "Dr. Stefan Weber",
            "s.weber",
            "admin@it-projecthub.de",
            passwordHash,
            Role.ADMIN,
            true,
            "IT-Operations & Governance Lead",
            baseTime
        );
        AppUser pm1 = new AppUser(
            "usr-pm-1",
            "tenant-nexum",
            "Katrin Hoffmann",
            "k.hoffmann",
            "k.hoffmann@it-projecthub.de",
            passwordHash,
            Role.PROJECT_MANAGER,
            true,
            "Senior Projektleiterin Cloud & ERP",
            baseTime.plusSeconds(60)
        );
        AppUser pm2 = new AppUser(
            "usr-pm-2",
            "tenant-nexum",
            "Markus Lindner",
            "m.lindner",
            "m.lindner@it-projecthub.de",
            passwordHash,
            Role.PROJECT_MANAGER,
            true,
            "Projektleiter Security & IAM",
            baseTime.plusSeconds(120)
        );
        AppUser emp1 = new AppUser(
            "usr-emp-1",
            "tenant-nexum",
            "Lena Fischer",
            "l.fischer",
            "l.fischer@it-projecthub.de",
            passwordHash,
            Role.EMPLOYEE,
            true,
            "Senior Backend-Entwicklerin (Java / Spring)",
            baseTime.plusSeconds(180)
        );
        AppUser emp2 = new AppUser(
            "usr-emp-2",
            "tenant-nexum",
            "Jonas Becker",
            "j.becker",
            "j.becker@it-projecthub.de",
            passwordHash,
            Role.EMPLOYEE,
            true,
            "Cloud & DevOps Engineer",
            baseTime.plusSeconds(240)
        );
        AppUser emp3 = new AppUser(
            "usr-emp-3",
            "tenant-nexum",
            "Sarah Wagner",
            "s.wagner",
            "s.wagner@it-projecthub.de",
            passwordHash,
            Role.EMPLOYEE,
            true,
            "Frontend-Architektin (React / TypeScript)",
            baseTime.plusSeconds(300)
        );
        AppUser emp4 = new AppUser(
            "usr-emp-4",
            "tenant-nexum",
            "Tim Neumann",
            "t.neumann",
            "t.neumann@it-projecthub.de",
            passwordHash,
            Role.EMPLOYEE,
            true,
            "IAM & Network Security Specialist",
            baseTime.plusSeconds(360)
        );
        userRepository.saveAll(List.of(admin, pm1, pm2, emp1, emp2, emp3, emp4));

        // 3 Kundenprojekte (davon 1 archiviert)
        Project p1 = new Project(
            "prj-erp-cloud",
            "tenant-nexum",
            "Cloud-Migration & ERP-Anbindung",
            "Migration der produktiven Warenwirtschaft und Finanzbuchhaltung auf eine hochverfügbare Kubernetes-Plattform inklusive Schnittstellen-Refactoring.",
            "Südwest Logistik AG",
            false,
            LocalDate.of(2026, 9, 1),
            LocalDate.of(2027, 2, 28),
            Instant.parse("2026-08-20T10:00:00Z"),
            Instant.parse("2026-12-10T14:30:00Z"),
            pm1
        );
        p1.setAssignedMembers(Set.of(emp1, emp2, emp3));

        Project p2 = new Project(
            "prj-zero-trust",
            "tenant-nexum",
            "Zero-Trust Identity & SSO Rollout",
            "Einführung von OIDC/SAML2 Single Sign-On, Hardware-MFA und rollenbasierter Zugriffskontrolle für 650 interne und externe Arbeitsplätze.",
            "RheinMain MedTech GmbH",
            false,
            LocalDate.of(2026, 10, 15),
            LocalDate.of(2027, 3, 15),
            Instant.parse("2026-10-02T11:15:00Z"),
            Instant.parse("2026-12-12T09:45:00Z"),
            pm2
        );
        p2.setAssignedMembers(Set.of(emp1, emp4));

        Project p3 = new Project(
            "prj-legacy-api",
            "tenant-nexum",
            "Legacy-Portal Ablösung & API-Gateway",
            "Ablösung des monolithischen Kundenportals durch ein modulares React-Frontend und ein zentrales Spring Cloud API-Gateway mit OAuth2.",
            "Nordhafen Spedition GmbH",
            true,
            LocalDate.of(2026, 1, 10),
            LocalDate.of(2026, 8, 31),
            Instant.parse("2026-01-05T08:30:00Z"),
            Instant.parse("2026-09-03T16:00:00Z"),
            pm1
        );
        p3.setAssignedMembers(Set.of(emp2, emp3));

        projectRepository.saveAll(List.of(p1, p2, p3));

        // Aufgaben in unterschiedlichen Status
        List<Task> tasks = List.of(
            new Task(
                "tsk-101", "tenant-nexum",
                "PostgreSQL-Cluster mit Point-in-Time-Recovery aufsetzen",
                "Bereitstellung des verwalteten Datenbankclusters in Frankfurt inklusive automatisierter täglicher Snapshots und Failover-Test.",
                TaskStatus.ERLEDIGT, TaskPriority.HOCH, LocalDate.of(2026, 11, 15),
                p1, emp2, pm1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-102", "tenant-nexum",
                "REST-Adapter für DATEV-Buchungsexport implementieren",
                "Asynchroner Export-Service in Spring Boot mit idempotenter Auftragsverarbeitung und Fehlerprotokollierung.",
                TaskStatus.ERLEDIGT, TaskPriority.KRITISCH, LocalDate.of(2026, 11, 30),
                p1, emp1, pm1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-103", "tenant-nexum",
                "Mandantentrennung im Beleg-Upload-Service testen",
                "Automatisierte Integrationstests für tenantId-Isolation über alle Storage-Buckets und API-Endpunkte hinweg.",
                TaskStatus.IN_BEARBEITUNG, TaskPriority.KRITISCH, LocalDate.of(2026, 12, 22),
                p1, emp1, pm1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-104", "tenant-nexum",
                "Lagerbestand-Dashboard mit Live-Filterung umsetzen",
                "Tabellarische Bestandsansicht mit CSV-Export, Sortierung nach Lagerort und Schwellenwert-Warnungen.",
                TaskStatus.IN_BEARBEITUNG, TaskPriority.MITTEL, LocalDate.of(2026, 12, 28),
                p1, emp3, pm1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-105", "tenant-nexum",
                "Lasttest für Jahresabschluss-Batchlauf durchführen",
                "Simulation von 50.000 Buchungssätzen pro Stunde unter produktionsnahen Netzwerkbedingungen.",
                TaskStatus.OFFEN, TaskPriority.HOCH, LocalDate.of(2027, 1, 12),
                p1, emp2, pm1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-106", "tenant-nexum",
                "Schulungsunterlagen für Key-User finalisieren",
                "Praxisleitfaden für die Buchhaltungsabteilung inklusive Checkliste für den Go-Live-Tag.",
                TaskStatus.OFFEN, TaskPriority.NIEDRIG, LocalDate.of(2027, 1, 25),
                p1, emp3, emp3.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-201", "tenant-nexum",
                "Keycloak-Realm und Active-Directory-Föderation einrichten",
                "Anbindung des bestehenden LDAP-Verzeichnisses via LDAPS inklusive Gruppen-Synchronisation für Fachabteilungen.",
                TaskStatus.ERLEDIGT, TaskPriority.KRITISCH, LocalDate.of(2026, 11, 20),
                p2, emp4, pm2.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-202", "tenant-nexum",
                "Spring Security Resource-Server für Klinik-Apps konfigurieren",
                "JWT-Signaturprüfung und feingranulare RBAC-Scopes für das Patienten- und Geräteportal.",
                TaskStatus.IN_BEARBEITUNG, TaskPriority.HOCH, LocalDate.of(2026, 12, 20),
                p2, emp1, pm2.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-203", "tenant-nexum",
                "FIDO2-Hardware-Token-Rollout für Pilotgruppe vorbereiten",
                "Ausgabe und Registrierung von 40 Security-Keys für die IT-Administration und Geschäftsführung.",
                TaskStatus.OFFEN, TaskPriority.HOCH, LocalDate.of(2027, 1, 8),
                p2, emp4, pm2.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-204", "tenant-nexum",
                "Notfall-Break-Glass-Zugang dokumentieren",
                "Revisionssicheres Verfahren für den physischen Notfallzugriff bei Ausfall des Identity-Providers.",
                TaskStatus.OFFEN, TaskPriority.MITTEL, LocalDate.of(2027, 1, 19),
                p2, emp1, emp1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-301", "tenant-nexum",
                "Routing-Regeln und Rate-Limiting im API-Gateway definieren",
                "Konfiguration der Gateway-Routen sowie Schutzmechanismen gegen Lastspitzen auf öffentlichen Endpunkten.",
                TaskStatus.ERLEDIGT, TaskPriority.HOCH, LocalDate.of(2026, 6, 15),
                p3, emp2, pm1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-302", "tenant-nexum",
                "Sendungsstatus-Übersicht in React barrierefrei umsetzen",
                "Umsetzung nach WCAG 2.1 AA inklusive Tastaturnavigation und druckoptimierter Lieferscheinansicht.",
                TaskStatus.ERLEDIGT, TaskPriority.MITTEL, LocalDate.of(2026, 7, 20),
                p3, emp3, pm1.getId(), baseTime, baseTime
            ),
            new Task(
                "tsk-303", "tenant-nexum",
                "Abnahmeprotokoll und Betriebsübergabe an Kunden-IT",
                "Finale Übergabe der Betriebshandbücher, Runbooks und Monitoring-Dashboards.",
                TaskStatus.ERLEDIGT, TaskPriority.NIEDRIG, LocalDate.of(2026, 8, 28),
                p3, emp2, pm1.getId(), baseTime, baseTime
            )
        );
        taskRepository.saveAll(tasks);
    }
}
