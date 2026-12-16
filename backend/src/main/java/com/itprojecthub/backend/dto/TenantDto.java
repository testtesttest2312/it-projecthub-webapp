package com.itprojecthub.backend.dto;

import java.time.Instant;

public record TenantDto(
    String id,
    String name,
    String domain,
    Instant createdAt
) {
}
