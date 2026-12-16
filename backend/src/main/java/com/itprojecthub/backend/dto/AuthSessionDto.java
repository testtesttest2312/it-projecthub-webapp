package com.itprojecthub.backend.dto;

public record AuthSessionDto(
    String token,
    UserDto user,
    TenantDto tenant
) {
}
