package com.sanaaty.sanaaty_back_end.requests.dto.request;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateServiceRequestRequest(
        @NotNull UUID artisanId,
        @Size(max = 200) String title,
        @NotBlank @Size(max = 5000) String description,
        @NotBlank @Size(max = 100) String locationCity,
        @NotBlank @Size(max = 150) String locationArea,
        @Size(max = 500) String locationDirections,
        LocalDate preferredStartDate,
        LocalDate preferredEndDate
) {
}
