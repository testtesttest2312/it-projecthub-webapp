package com.itprojecthub.backend.dto;

import com.itprojecthub.backend.model.Role;
import jakarta.validation.constraints.NotNull;

public record DemoLoginRequestDto(
    @NotNull(message = "Bitte wählen Sie eine Demo-Rolle aus.")
    Role role
) {
}
