package com.sanaaty.sanaaty_back_end.shops.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;

public record ShopPublicResponse(
        UUID id,
        SellerType sellerType,
        String tradeName,
        String description,
        String city,
        boolean verified,
        ShopVerificationStatus verificationStatus,
        Instant createdAt
) {

    public static ShopPublicResponse from(Shop shop) {
        return new ShopPublicResponse(
                shop.getId(),
                shop.getSellerType(),
                shop.getTradeName(),
                shop.getDescription(),
                shop.getCity(),
                shop.isVerified(),
                shop.getVerificationStatus(),
                shop.getCreatedAt());
    }
}
