package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;

public record ShopVerificationStatusResponse(
        UUID shopId,
        boolean verified,
        ShopVerificationStatus verificationStatus) {
}
