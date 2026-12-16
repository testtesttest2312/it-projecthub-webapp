package com.itprojecthub.backend.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ProjectDto(
    String id,
    String tenantId,
    String title,
    String description,
    String customerName,
    boolean archived,
    String status,
    String managerId,
    List<String> memberIds,
    LocalDate startDate,
    LocalDate targetDate,
    Instant createdAt,
    Instant updatedAt
) {
}
