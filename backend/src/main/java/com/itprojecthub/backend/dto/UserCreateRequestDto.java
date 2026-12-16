package com.itprojecthub.backend.dto;

import com.itprojecthub.backend.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserCreateRequestDto(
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

    @NotBlank(message = "Das Initialpasswort ist ein Pflichtfeld.")
    @Size(min = 6, max = 128, message = "Das Passwort muss zwischen 6 und 128 Zeichen umfassen.")
    String password,

    @NotNull(message = "Bitte wählen Sie eine Rolle aus.")
    Role role,

    String jobTitle,

    Boolean active
) {
}
