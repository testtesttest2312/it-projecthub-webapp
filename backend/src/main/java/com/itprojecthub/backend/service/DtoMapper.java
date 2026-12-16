package com.itprojecthub.backend.service;

import com.itprojecthub.backend.dto.TenantDto;
import com.itprojecthub.backend.dto.UserDto;
import com.itprojecthub.backend.dto.ProjectDto;
import com.itprojecthub.backend.dto.TaskDto;
import com.itprojecthub.backend.model.AppUser;
import com.itprojecthub.backend.model.Project;
import com.itprojecthub.backend.model.Task;
import com.itprojecthub.backend.model.Tenant;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DtoMapper {

    public TenantDto toTenantDto(Tenant tenant) {
        return new TenantDto(
            tenant.getId(),
            tenant.getName(),
            tenant.getDomain(),
            tenant.getCreatedAt()
        );
    }

    public UserDto toUserDto(AppUser user) {
        return new UserDto(
            user.getId(),
            user.getTenantId(),
            user.getName(),
            user.getName(),
            user.getEmail(),
            user.getUsername(),
            user.getRole(),
            user.isActive(),
            user.getJobTitle(),
            user.getCreatedAt()
        );
    }

    public ProjectDto toProjectDto(Project project) {
        List<String> memberIds = project.getAssignedMembers().stream()
            .map(AppUser::getId)
            .sorted()
            .toList();

        return new ProjectDto(
            project.getId(),
            project.getTenantId(),
            project.getTitle(),
            project.getDescription(),
            project.getCustomerName(),
            project.isArchived(),
            project.isArchived() ? "ARCHIVIERT" : "AKTIV",
            project.getProjectManager().getId(),
            memberIds,
            project.getStartDate(),
            project.getTargetDate(),
            project.getCreatedAt(),
            project.getUpdatedAt()
        );
    }

    public TaskDto toTaskDto(Task task) {
        return new TaskDto(
            task.getId(),
            task.getTenantId(),
            task.getProject().getId(),
            task.getTitle(),
            task.getDescription(),
            task.getPriority(),
            task.getStatus(),
            task.getDueDate(),
            task.getAssignee() != null ? task.getAssignee().getId() : null,
            task.getCreatedById(),
            task.getCreatedAt(),
            task.getUpdatedAt()
        );
    }
}
