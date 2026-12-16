package com.itprojecthub.backend.service;

import com.itprojecthub.backend.dto.ProjectCreateRequestDto;
import com.itprojecthub.backend.dto.ProjectDto;
import com.itprojecthub.backend.dto.ProjectUpdateRequestDto;
import com.itprojecthub.backend.exception.ApiException;
import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.model.Project;
import com.itprojecthub.backend.model.Role;
import com.itprojecthub.backend.repository.ProjectRepository;
import com.itprojecthub.backend.repository.UserRepository;
import com.itprojecthub.backend.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final DtoMapper mapper;

    public ProjectService(
        ProjectRepository projectRepository,
        UserRepository userRepository,
        DtoMapper mapper
    ) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<ProjectDto> getProjects(UserPrincipal principal) {
        List<Project> projects;
        if (principal.getRole() == Role.ADMIN || principal.getRole() == Role.PROJECT_MANAGER) {
            projects = projectRepository.findAllByTenantIdWithRelations(principal.getTenantId());
        } else {
            projects = projectRepository.findByTenantIdAndMemberId(
                principal.getTenantId(),
                principal.getId()
            );
        }
        return projects.stream().map(mapper::toProjectDto).toList();
    }

    @Transactional(readOnly = true)
    public ProjectDto getProjectById(UserPrincipal principal, String projectId) {
        Project project = findAccessibleProject(principal, projectId);
        return mapper.toProjectDto(project);
    }

    @Transactional
    public ProjectDto createProject(UserPrincipal principal, ProjectCreateRequestDto dto) {
        requireManagerOrAdmin(principal);

        AppUser manager = userRepository.findById(principal.getId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "USER_NOT_FOUND",
                "Angemeldetes Benutzerkonto nicht gefunden."
            ));

        LocalDate startDate = dto.startDate() != null ? dto.startDate() : LocalDate.now();
        LocalDate targetDate = dto.targetDate() != null ? dto.targetDate() : startDate.plusDays(90);

        if (targetDate.isBefore(startDate)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Das Zieldatum darf nicht vor dem Startdatum liegen."
            );
        }

        Instant now = Instant.now();
        Project project = new Project(
            "prj-" + UUID.randomUUID().toString().substring(0, 8),
            principal.getTenantId(),
            dto.title().trim(),
            dto.description() != null ? dto.description().trim() : "",
            dto.customerName().trim(),
            false,
            startDate,
            targetDate,
            now,
            now,
            manager
        );

        project.setAssignedMembers(resolveTenantMembers(principal.getTenantId(), dto.memberIds()));
        Project saved = projectRepository.save(project);
        return mapper.toProjectDto(saved);
    }

    @Transactional
    public ProjectDto updateProject(
        UserPrincipal principal,
        String projectId,
        ProjectUpdateRequestDto dto
    ) {
        requireManagerOrAdmin(principal);

        Project project = projectRepository.findByIdAndTenantIdWithRelations(
                projectId,
                principal.getTenantId()
            )
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "PROJECT_NOT_FOUND",
                "Das angeforderte Projekt existiert nicht."
            ));

        LocalDate startDate = dto.startDate() != null ? dto.startDate() : project.getStartDate();
        LocalDate targetDate = dto.targetDate() != null ? dto.targetDate() : project.getTargetDate();
        if (targetDate.isBefore(startDate)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "VALIDATION_ERROR",
                "Das Zieldatum darf nicht vor dem Startdatum liegen."
            );
        }

        project.setTitle(dto.title().trim());
        if (dto.description() != null) {
            project.setDescription(dto.description().trim());
        }
        project.setCustomerName(dto.customerName().trim());
        project.setStartDate(startDate);
        project.setTargetDate(targetDate);

        if (dto.archived() != null) {
            project.setArchived(dto.archived());
        } else if (dto.status() != null) {
            project.setArchived("ARCHIVIERT".equalsIgnoreCase(dto.status().trim()));
        }

        if (dto.memberIds() != null) {
            project.setAssignedMembers(resolveTenantMembers(principal.getTenantId(), dto.memberIds()));
        }
        project.setUpdatedAt(Instant.now());

        return mapper.toProjectDto(projectRepository.save(project));
    }

    @Transactional
    public ProjectDto setArchiveStatus(
        UserPrincipal principal,
        String projectId,
        boolean archived
    ) {
        requireManagerOrAdmin(principal);

        Project project = projectRepository.findByIdAndTenantIdWithRelations(
                projectId,
                principal.getTenantId()
            )
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "PROJECT_NOT_FOUND",
                "Projekt wurde nicht gefunden."
            ));

        project.setArchived(archived);
        project.setUpdatedAt(Instant.now());
        return mapper.toProjectDto(projectRepository.save(project));
    }

    @Transactional
    public ProjectDto updateMembers(
        UserPrincipal principal,
        String projectId,
        List<String> memberIds
    ) {
        requireManagerOrAdmin(principal);

        Project project = projectRepository.findByIdAndTenantIdWithRelations(
                projectId,
                principal.getTenantId()
            )
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "PROJECT_NOT_FOUND",
                "Projekt wurde nicht gefunden."
            ));

        project.setAssignedMembers(resolveTenantMembers(principal.getTenantId(), memberIds));
        project.setUpdatedAt(Instant.now());
        return mapper.toProjectDto(projectRepository.save(project));
    }

    public Project findAccessibleProject(UserPrincipal principal, String projectId) {
        Project project = projectRepository.findByIdAndTenantIdWithRelations(
                projectId,
                principal.getTenantId()
            )
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "PROJECT_NOT_FOUND",
                "Das angeforderte Projekt existiert nicht."
            ));

        if (!canAccessProject(principal, project)) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "Zugriff verweigert: Sie sind diesem Projekt nicht zugeordnet."
            );
        }
        return project;
    }

    public boolean canAccessProject(UserPrincipal principal, Project project) {
        if (!project.getTenantId().equals(principal.getTenantId())) {
            return false;
        }
        if (principal.getRole() == Role.ADMIN || principal.getRole() == Role.PROJECT_MANAGER) {
            return true;
        }
        return project.getAssignedMembers().stream()
            .anyMatch(member -> member.getId().equals(principal.getId()));
    }

    private void requireManagerOrAdmin(UserPrincipal principal) {
        if (principal.getRole() != Role.PROJECT_MANAGER && principal.getRole() != Role.ADMIN) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "Fehlende Berechtigung: Nur Projektleiter:innen oder Administrator:innen dürfen Projekte verwalten."
            );
        }
    }

    private Set<AppUser> resolveTenantMembers(String tenantId, List<String> memberIds) {
        Set<AppUser> members = new LinkedHashSet<>();
        if (memberIds == null || memberIds.isEmpty()) {
            return members;
        }
        for (String memberId : memberIds) {
            if (memberId == null || memberId.isBlank()) {
                continue;
            }
            userRepository.findById(memberId)
                .filter(u -> u.getTenantId().equals(tenantId) && u.isActive())
                .ifPresent(members::add);
        }
        return members;
    }
}
