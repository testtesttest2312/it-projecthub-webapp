package com.itprojecthub.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record ProjectUpdateRequestDto(
    @NotBlank(message = "Der Projekttitel ist ein Pflichtfeld.")
    @Size(max = 200, message = "Der Projekttitel darf maximal 200 Zeichen umfassen.")
    String title,

    @Size(max = 2000, message = "Die Beschreibung darf maximal 2000 Zeichen umfassen.")
    String description,

    @NotBlank(message = "Der Kundenname ist ein Pflichtfeld.")
    @Size(max = 180, message = "Der Kundenname darf maximal 180 Zeichen umfassen.")
    String customerName,

    Boolean archived,

    String status,

    List<String> memberIds,

    LocalDate startDate,

    LocalDate targetDate
) {
}
