package com.sanaaty.sanaaty_back_end.trades.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TradeRequest(
        @NotBlank @Size(max = 100) String name,
        String description
) {
}
