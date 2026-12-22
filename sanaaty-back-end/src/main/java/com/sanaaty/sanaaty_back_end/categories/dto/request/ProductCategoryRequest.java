package com.sanaaty.sanaaty_back_end.categories.dto.request;

import java.util.UUID;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProductCategoryRequest(
        @NotBlank @Size(max = 150) String name,
        UUID parentId) {
}
