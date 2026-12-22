package com.sanaaty.sanaaty_back_end.shops.dto.request;

import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ShopProfileRequest(
        @NotNull SellerType sellerType,
        @NotBlank @Size(max = 200) String tradeName,
        @Size(max = 2000) String description,
        @Size(max = 255) String address,
        @Size(max = 255) String publicAddress,
        @Size(max = 100) String city,
        @Size(max = 20) String phone,
        Double latitude,
        Double longitude) {

    public ShopProfileRequest(
            SellerType sellerType,
            String tradeName,
            String description,
            String address,
            String city,
            String phone) {
        this(sellerType, tradeName, description, address, null, city, phone, null, null);
    }
}
