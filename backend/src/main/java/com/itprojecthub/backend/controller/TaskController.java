package com.itprojecthub.backend.controller;

import com.itprojecthub.backend.dto.TaskCreateRequestDto;
import com.itprojecthub.backend.dto.TaskDto;
import com.itprojecthub.backend.dto.TaskStatusUpdateDto;
import com.itprojecthub.backend.dto.TaskUpdateRequestDto;
import com.itprojecthub.backend.security.UserPrincipal;
import com.itprojecthub.backend.service.TaskService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping("/tasks")
    public ResponseEntity<List<TaskDto>> listAccessibleTasks(
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.ok(taskService.getAllAccessibleTasks(principal));
    }

    @GetMapping("/projects/{projectId}/tasks")
    public ResponseEntity<List<TaskDto>> listTasksByProject(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String projectId
    ) {
        return ResponseEntity.ok(taskService.getTasksByProject(principal, projectId));
    }

    @PostMapping("/projects/{projectId}/tasks")
    public ResponseEntity<TaskDto> createTask(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String projectId,
        @Valid @RequestBody TaskCreateRequestDto request
    ) {
        TaskDto created = taskService.createTask(principal, projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/tasks/{id}")
    public ResponseEntity<TaskDto> updateTask(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id,
        @Valid @RequestBody TaskUpdateRequestDto request
    ) {
        return ResponseEntity.ok(taskService.updateTask(principal, id, request));
    }

    @PatchMapping("/tasks/{id}/status")
    public ResponseEntity<TaskDto> updateTaskStatus(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id,
        @Valid @RequestBody TaskStatusUpdateDto request
    ) {
        return ResponseEntity.ok(taskService.updateTaskStatus(principal, id, request.status()));
    }

    @DeleteMapping("/tasks/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'PROJECT_MANAGER')")
    public ResponseEntity<Void> deleteTask(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable String id
    ) {
        taskService.deleteTask(principal, id);
        return ResponseEntity.noContent().build();
    }
}
