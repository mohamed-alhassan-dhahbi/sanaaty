package com.sanaaty.sanaaty_back_end.shops.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;

public record ShopPrivateResponse(
        UUID id,
        UUID ownerCustomerId,
        UUID ownerArtisanId,
        SellerType sellerType,
        String tradeName,
        String description,
        String address,
        String publicAddress,
        String city,
        Double latitude,
        Double longitude,
        String phone,
        boolean verified,
        ShopVerificationStatus verificationStatus,
        Instant createdAt
) {

    public static ShopPrivateResponse from(Shop shop) {
        return new ShopPrivateResponse(
                shop.getId(),
                shop.getOwnerCustomer() == null ? null : shop.getOwnerCustomer().getId(),
                shop.getOwnerArtisan() == null ? null : shop.getOwnerArtisan().getId(),
                shop.getSellerType(),
                shop.getTradeName(),
                shop.getDescription(),
                shop.getAddress(),
                shop.getPublicAddress(),
                shop.getCity(),
                shop.getLatitude(),
                shop.getLongitude(),
                shop.getPhone(),
                shop.isVerified(),
                shop.getVerificationStatus(),
                shop.getCreatedAt());
    }
}
