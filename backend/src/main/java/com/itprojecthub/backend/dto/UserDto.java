package com.itprojecthub.backend.dto;

import com.itprojecthub.backend.model.Role;

import java.time.Instant;

public record UserDto(
    String id,
    String tenantId,
    String name,
    String fullName,
    String email,
    String username,
    Role role,
    boolean active,
    String jobTitle,
    Instant createdAt
) {
}
