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
        String publicAddress,
        String city,
        boolean verified,
        ShopVerificationStatus verificationStatus,
        Instant createdAt,
        Double distanceKm
) {

    public ShopPublicResponse(
            UUID id,
            SellerType sellerType,
            String tradeName,
            String description,
            String city,
            boolean verified,
            ShopVerificationStatus verificationStatus,
            Instant createdAt) {
        this(id, sellerType, tradeName, description, null, city, verified, verificationStatus, createdAt, null);
    }

    public ShopPublicResponse(
            UUID id,
            SellerType sellerType,
            String tradeName,
            String description,
            String publicAddress,
            String city,
            boolean verified,
            ShopVerificationStatus verificationStatus,
            Instant createdAt) {
        this(id, sellerType, tradeName, description, publicAddress, city, verified, verificationStatus, createdAt, null);
    }

    public static ShopPublicResponse from(Shop shop) {
        return from(shop, null);
    }

    public static ShopPublicResponse from(Shop shop, Double distanceKm) {
        return new ShopPublicResponse(
                shop.getId(),
                shop.getSellerType(),
                shop.getTradeName(),
                shop.getDescription(),
                shop.getPublicAddress(),
                shop.getCity(),
                shop.isVerified(),
                shop.getVerificationStatus(),
                shop.getCreatedAt(),
                distanceKm);
    }
}
