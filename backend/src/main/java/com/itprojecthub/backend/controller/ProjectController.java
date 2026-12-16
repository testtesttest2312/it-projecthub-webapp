package com.itprojecthub.backend.controller;

import com.itprojecthub.backend.dto.ProjectArchiveRequestDto;
import com.itprojecthub.backend.dto.ProjectCreateRequestDto;
import com.itprojecthub.backend.dto.ProjectDto;
import com.itprojecthub.backend.dto.ProjectMembersUpdateDto;
import com.itprojecthub.backend.dto.ProjectUpdateRequestDto;
import com.itprojecthub.backend.dto.UserDto;
import com.itprojecthub.backend.security.UserPrincipal;
import com.itprojecthub.backend.service.ProjectService;
import com.itprojecthub.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;
    private final UserService userService;

    public ProjectController(ProjectService projectService, UserService userService) {
        this.projectService = projectService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<ProjectDto>> listProjects(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(projectService.getProjects(principal));
    }

    @GetMapping("/assignable-users")
    public ResponseEntity<List<UserDto>> listAssignableUsers(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(userService.getAssignableUsersForTenant(principal));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectDto> getProjectById(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id
    ) {
        return ResponseEntity.ok(projectService.getProjectById(principal, id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER')")
    public ResponseEntity<ProjectDto> createProject(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody ProjectCreateRequestDto request
    ) {
        ProjectDto created = projectService.createProject(principal, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER')")
    public ResponseEntity<ProjectDto> updateProject(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id,
        @Valid @RequestBody ProjectUpdateRequestDto request
    ) {
        return ResponseEntity.ok(projectService.updateProject(principal, id, request));
    }

    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER')")
    public ResponseEntity<ProjectDto> setArchiveStatus(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id,
        @Valid @RequestBody ProjectArchiveRequestDto request
    ) {
        return ResponseEntity.ok(
            projectService.setArchiveStatus(principal, id, Boolean.TRUE.equals(request.archived()))
        );
    }

    @PutMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER')")
    public ResponseEntity<ProjectDto> updateProjectMembers(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id,
        @Valid @RequestBody ProjectMembersUpdateDto request
    ) {
        return ResponseEntity.ok(projectService.updateMembers(principal, id, request.memberIds()));
    }
}
