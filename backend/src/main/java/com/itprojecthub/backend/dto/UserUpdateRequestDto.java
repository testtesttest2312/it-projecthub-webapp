package com.itprojecthub.backend.dto;

import com.itprojecthub.backend.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserUpdateRequestDto(
    String tenantId,

    @NotBlank(message = "Der vollständige Name ist ein Pflichtfeld.")
    @Size(max = 140, message = "Der Name darf maximal 140 Zeichen lang sein.")
    String fullName,

    @NotBlank(message = "Die E-Mail-Adresse ist ein Pflichtfeld.")
    @Email(message = "Bitte geben Sie eine gültige E-Mail-Adresse ein.")
    String email,

    @NotBlank(message = "Der Benutzername ist ein Pflichtfeld.")
    @Size(max = 80, message = "Der Benutzername darf maximal 80 Zeichen lang sein.")
    String username,

    @NotNull(message = "Bitte wählen Sie eine Rolle aus.")
    Role role,

    String jobTitle,

    @NotNull(message = "Bitte geben Sie den Aktiv-Status an.")
    Boolean active
) {
}
