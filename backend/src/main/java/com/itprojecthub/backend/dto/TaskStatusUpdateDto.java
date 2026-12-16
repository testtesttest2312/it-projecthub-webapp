package com.itprojecthub.backend.dto;

import com.itprojecthub.backend.model.TaskStatus;
import jakarta.validation.constraints.NotNull;

public record TaskStatusUpdateDto(
    @NotNull(message = "Bitte geben Sie einen gültigen Aufgabenstatus an.")
    TaskStatus status
) {
}
