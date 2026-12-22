package com.sanaaty.sanaaty_back_end.categories.dto.request;

import jakarta.validation.constraints.NotNull;

public record ProductCategoryActivationRequest(
        @NotNull Boolean active) {
}
