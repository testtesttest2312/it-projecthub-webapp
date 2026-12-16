package com.itprojecthub.backend.dto;

import jakarta.validation.constraints.NotNull;

public record ProjectArchiveRequestDto(
    @NotNull(message = "Bitte geben Sie den Archivierungsstatus (archived) an.")
    Boolean archived
) {
}
