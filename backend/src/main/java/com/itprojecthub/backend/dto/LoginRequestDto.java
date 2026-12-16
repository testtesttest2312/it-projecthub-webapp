package com.itprojecthub.backend.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginRequestDto(
    @NotBlank(message = "Bitte geben Sie E-Mail oder Benutzername ein.")
    String identifier,

    @NotBlank(message = "Bitte geben Sie ein Passwort ein.")
    String password
) {
}
