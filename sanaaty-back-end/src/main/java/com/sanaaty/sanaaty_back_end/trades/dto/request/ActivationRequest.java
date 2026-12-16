package com.sanaaty.sanaaty_back_end.trades.dto.request;

import jakarta.validation.constraints.NotNull;

public record ActivationRequest(
        @NotNull Boolean active
) {
}
