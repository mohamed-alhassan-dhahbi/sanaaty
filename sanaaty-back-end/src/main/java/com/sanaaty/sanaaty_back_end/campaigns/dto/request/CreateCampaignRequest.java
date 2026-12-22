package com.sanaaty.sanaaty_back_end.campaigns.dto.request;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignTargetType;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateCampaignRequest(
        @NotNull CampaignTargetType targetType,
        UUID productId,
        @NotBlank @Size(max = 150) String title,
        @NotNull @DecimalMin("0.00") @Digits(integer = 10, fraction = 2) BigDecimal budgetDt,
        @NotNull Instant startsAt,
        @NotNull Instant endsAt) {
}
