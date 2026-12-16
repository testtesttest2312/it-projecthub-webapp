package com.itprojecthub.backend.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public record ProjectMembersUpdateDto(
    @NotNull(message = "Die Mitgliederliste darf nicht null sein.")
    List<String> memberIds
) {
}
