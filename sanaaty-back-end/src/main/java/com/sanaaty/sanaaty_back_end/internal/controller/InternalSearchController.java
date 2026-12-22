package com.sanaaty.sanaaty_back_end.internal.controller;

import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.products.dto.response.ProductCatalogPageResponse;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCatalogSort;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopSearchPageResponse;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.service.ShopProfileService;
import com.sanaaty.sanaaty_back_end.users.search.dto.ArtisanSearchPageResponse;
import com.sanaaty.sanaaty_back_end.users.search.service.ArtisanSearchService;

@RestController
@RequestMapping("/api/internal/search")
@PreAuthorize("hasRole('INTERNAL_SERVICE')")
public class InternalSearchController {

    private final ProductCatalogService productCatalogService;
    private final ShopProfileService shopProfileService;
    private final ArtisanSearchService artisanSearchService;

    public InternalSearchController(
            ProductCatalogService productCatalogService,
            ShopProfileService shopProfileService,
            ArtisanSearchService artisanSearchService) {
        this.productCatalogService = productCatalogService;
        this.shopProfileService = shopProfileService;
        this.artisanSearchService = artisanSearchService;
    }

    @GetMapping("/products")
    public ProductCatalogPageResponse searchProducts(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) BigDecimal minimumPrice,
            @RequestParam(required = false) BigDecimal maximumPrice,
            @RequestParam(required = false) ProductCondition condition,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) ProductAvailabilityStatus availability,
            @RequestParam(required = false) SellerType sellerType,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(required = false) ProductCatalogSort sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return productCatalogService.search(
                keyword, categoryId, minimumPrice, maximumPrice, condition,
                brand, availability, sellerType, city,
                latitude, longitude, radiusKm, sort, page, size);
    }

    @GetMapping("/shops")
    public ShopSearchPageResponse searchShops(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return shopProfileService.searchPublicShops(keyword, city, latitude, longitude, radiusKm, page, size);
    }

    @GetMapping("/artisans")
    public ArtisanSearchPageResponse searchArtisans(
            @RequestParam(required = false) UUID tradeId,
            @RequestParam(required = false) UUID specialtyId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return artisanSearchService.search(
                tradeId, specialtyId, keyword, city, latitude, longitude, radiusKm, page, size);
    }

    @GetMapping("/services")
    public ArtisanSearchPageResponse searchServices(
            @RequestParam(required = false) UUID tradeId,
            @RequestParam(required = false) UUID specialtyId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return artisanSearchService.search(
                tradeId, specialtyId, keyword, city, latitude, longitude, radiusKm, page, size);
    }
}
