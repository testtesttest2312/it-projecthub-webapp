package com.itprojecthub.backend.service;

import com.itprojecthub.backend.dto.TaskCreateRequestDto;
import com.itprojecthub.backend.dto.TaskDto;
import com.itprojecthub.backend.dto.TaskUpdateRequestDto;
import com.itprojecthub.backend.exception.ApiException;
import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.model.Project;
import com.itprojecthub.backend.model.Role;
import com.itprojecthub.backend.model.Task;
import com.itprojecthub.backend.model.TaskStatus;
import com.itprojecthub.backend.repository.ProjectRepository;
import com.itprojecthub.backend.repository.TaskRepository;
import com.itprojecthub.backend.repository.UserRepository;
import com.itprojecthub.backend.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectService projectService;
    private final DtoMapper mapper;

    public TaskService(
        TaskRepository taskRepository,
        ProjectRepository projectRepository,
        UserRepository userRepository,
        ProjectService projectService,
        DtoMapper mapper
    ) {
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.projectService = projectService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<TaskDto> getAllAccessibleTasks(UserPrincipal principal) {
        List<Project> visibleProjects;
        if (principal.getRole() == Role.ADMIN || principal.getRole() == Role.PROJECT_MANAGER) {
            visibleProjects = projectRepository.findAllByTenantIdWithRelations(principal.getTenantId());
        } else {
            visibleProjects = projectRepository.findByTenantIdAndMemberId(
                principal.getTenantId(),
                principal.getId()
            );
        }
        if (visibleProjects.isEmpty()) {
            return List.of();
        }
        List<String> projectIds = visibleProjects.stream().map(Project::getId).toList();
        return taskRepository.findByTenantIdAndProjectIdInWithRelations(
                principal.getTenantId(),
                projectIds
            )
            .stream()
            .map(mapper::toTaskDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<TaskDto> getTasksByProject(UserPrincipal principal, String projectId) {
        projectService.findAccessibleProject(principal, projectId);
        return taskRepository.findByProjectIdAndTenantIdWithRelations(
                projectId,
                principal.getTenantId()
            )
            .stream()
            .map(mapper::toTaskDto)
            .toList();
    }

    @Transactional
    public TaskDto createTask(
        UserPrincipal principal,
        String projectId,
        TaskCreateRequestDto dto
    ) {
        Project project = projectService.findAccessibleProject(principal, projectId);

        if (project.isArchived()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "PROJECT_ARCHIVED",
                "In archivierten Projekten können keine neuen Aufgaben angelegt werden."
            );
        }

        AppUser assignee = resolveAssignee(principal.getTenantId(), dto.assigneeId());
        Instant now = Instant.now();

        Task task = new Task(
            "tsk-" + UUID.randomUUID().toString().substring(0, 8),
            project.getTenantId(),
            dto.title().trim(),
            dto.description() != null ? dto.description().trim() : "",
            dto.status() != null ? dto.status() : TaskStatus.OFFEN,
            dto.priority(),
            dto.dueDate(),
            project,
            assignee,
            principal.getId(),
            now,
            now
        );

        return mapper.toTaskDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto updateTask(
        UserPrincipal principal,
        String taskId,
        TaskUpdateRequestDto dto
    ) {
        Task task = taskRepository.findByIdAndTenantIdWithRelations(taskId, principal.getTenantId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "TASK_NOT_FOUND",
                "Aufgabe wurde nicht gefunden."
            ));

        Project project = projectService.findAccessibleProject(principal, task.getProject().getId());
        if (project.isArchived()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "PROJECT_ARCHIVED",
                "Aufgaben in archivierten Projekten sind schreibgeschützt."
            );
        }

        task.setTitle(dto.title().trim());
        if (dto.description() != null) {
            task.setDescription(dto.description().trim());
        }
        task.setPriority(dto.priority());
        task.setStatus(dto.status());
        task.setDueDate(dto.dueDate());
        task.setAssignee(resolveAssignee(principal.getTenantId(), dto.assigneeId()));
        task.setUpdatedAt(Instant.now());

        return mapper.toTaskDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto updateTaskStatus(
        UserPrincipal principal,
        String taskId,
        TaskStatus nextStatus
    ) {
        Task task = taskRepository.findByIdAndTenantIdWithRelations(taskId, principal.getTenantId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "TASK_NOT_FOUND",
                "Aufgabe wurde nicht gefunden."
            ));

        Project project = projectService.findAccessibleProject(principal, task.getProject().getId());
        if (project.isArchived()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "PROJECT_ARCHIVED",
                "Statusänderungen sind in archivierten Projekten nicht möglich."
            );
        }

        task.setStatus(nextStatus);
        task.setUpdatedAt(Instant.now());
        return mapper.toTaskDto(taskRepository.save(task));
    }

    @Transactional
    public void deleteTask(UserPrincipal principal, String taskId) {
        if (principal.getRole() != Role.PROJECT_MANAGER && principal.getRole() != Role.ADMIN) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "Fehlende Berechtigung: Nur die Projektleitung oder Administration darf Aufgaben löschen."
            );
        }

        Task task = taskRepository.findByIdAndTenantIdWithRelations(taskId, principal.getTenantId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "TASK_NOT_FOUND",
                "Aufgabe wurde nicht gefunden."
            ));

        if (task.getProject().isArchived()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "PROJECT_ARCHIVED",
                "Aufgaben in archivierten Projekten können nicht gelöscht werden."
            );
        }

        taskRepository.delete(task);
    }

    private AppUser resolveAssignee(String tenantId, String assigneeId) {
        if (assigneeId == null || assigneeId.isBlank()) {
            return null;
        }
        AppUser assignee = userRepository.findById(assigneeId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_ASSIGNEE",
                "Die zugewiesene Person existiert nicht."
            ));
        if (!assignee.getTenantId().equals(tenantId) || !assignee.isActive()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_ASSIGNEE",
                "Die zugewiesene Person gehört nicht zum selben Mandanten oder ist deaktiviert."
            );
        }
        return assignee;
    }
}
