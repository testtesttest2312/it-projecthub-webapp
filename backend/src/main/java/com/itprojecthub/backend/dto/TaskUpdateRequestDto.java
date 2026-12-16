package com.itprojecthub.backend.dto;

import com.itprojecthub.backend.model.TaskPriority;
import com.itprojecthub.backend.model.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record TaskUpdateRequestDto(
    @NotBlank(message = "Der Aufgabentitel ist ein Pflichtfeld.")
    @Size(max = 220, message = "Der Aufgabentitel darf maximal 220 Zeichen umfassen.")
    String title,

    @Size(max = 2000, message = "Die Beschreibung darf maximal 2000 Zeichen umfassen.")
    String description,

    @NotNull(message = "Bitte wählen Sie eine Priorität aus.")
    TaskPriority priority,

    @NotNull(message = "Bitte wählen Sie einen Status aus.")
    TaskStatus status,

    @NotNull(message = "Bitte geben Sie ein Fälligkeitsdatum an.")
    LocalDate dueDate,

    String assigneeId
) {
}
