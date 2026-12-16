package com.itprojecthub.backend.dto;

import com.itprojecthub.backend.model.TaskPriority;
import com.itprojecthub.backend.model.TaskStatus;

import java.time.Instant;
import java.time.LocalDate;

public record TaskDto(
    String id,
    String tenantId,
    String projectId,
    String title,
    String description,
    TaskPriority priority,
    TaskStatus status,
    LocalDate dueDate,
    String assigneeId,
    String createdById,
    Instant createdAt,
    Instant updatedAt
) {
}
