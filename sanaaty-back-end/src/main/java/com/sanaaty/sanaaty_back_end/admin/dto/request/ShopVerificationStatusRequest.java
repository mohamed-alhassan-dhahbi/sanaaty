package com.sanaaty.sanaaty_back_end.admin.dto.request;

import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;

import jakarta.validation.constraints.NotNull;

public record ShopVerificationStatusRequest(
        @NotNull ShopVerificationStatus verificationStatus) {
}
