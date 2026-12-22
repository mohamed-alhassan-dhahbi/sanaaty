package com.sanaaty.sanaaty_back_end.shops.controller;

import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.shops.dto.request.ShopProfileRequest;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPrivateResponse;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopPublicResponse;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopSearchPageResponse;
import com.sanaaty.sanaaty_back_end.shops.service.ShopProfileService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/shops")
public class ShopProfileController {

    private final ShopProfileService shopProfileService;

    public ShopProfileController(ShopProfileService shopProfileService) {
        this.shopProfileService = shopProfileService;
    }

    @PutMapping("/me")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ShopPrivateResponse createOrUpdateMyShop(
            Authentication authentication,
            @Valid @RequestBody ShopProfileRequest request) {
        return shopProfileService.createOrUpdateMyShop(authentication, request);
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ShopPrivateResponse getMyShop(Authentication authentication) {
        return shopProfileService.getMyShop(authentication);
    }

    @GetMapping
    public ShopSearchPageResponse searchPublicShops(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return shopProfileService.searchPublicShops(keyword, city, latitude, longitude, radiusKm, page, size);
    }

    @GetMapping("/{shopId}")
    public ShopPublicResponse getPublicProfile(
            @PathVariable UUID shopId,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude) {
        if (latitude == null && longitude == null) {
            return shopProfileService.getPublicProfile(shopId);
        }
        return shopProfileService.getPublicProfile(shopId, latitude, longitude);
    }
}
