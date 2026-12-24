package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;

public record AdminShopResponse(
        UUID id,
        String tradeName,
        String city,
        SellerType sellerType,
        boolean verified,
        ShopVerificationStatus verificationStatus,
        String ownerType,
        UUID ownerId,
        String ownerName,
        Instant createdAt) {

    public static AdminShopResponse from(Shop shop) {
        Customer ownerCustomer = shop.getOwnerCustomer();
        Artisan ownerArtisan = shop.getOwnerArtisan();
        String ownerType;
        UUID ownerId;
        String ownerName;
        if (ownerArtisan != null) {
            ownerType = "ARTISAN";
            ownerId = ownerArtisan.getId();
            ownerName = ownerArtisan.getFirstName() + " " + ownerArtisan.getLastName();
        } else if (ownerCustomer != null) {
            ownerType = "CUSTOMER";
            ownerId = ownerCustomer.getId();
            ownerName = ownerCustomer.getFirstName() + " " + ownerCustomer.getLastName();
        } else {
            ownerType = null;
            ownerId = null;
            ownerName = null;
        }
        return new AdminShopResponse(
                shop.getId(),
                shop.getTradeName(),
                shop.getCity(),
                shop.getSellerType(),
                shop.isVerified(),
                shop.getVerificationStatus(),
                ownerType,
                ownerId,
                ownerName,
                shop.getCreatedAt());
    }
}
