package com.sanaaty.sanaaty_back_end.users.profile.controller;

import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.users.dto.response.ArtisanPublicResponse;
import com.sanaaty.sanaaty_back_end.users.profile.service.ArtisanProfileService;
import com.sanaaty.sanaaty_back_end.users.search.dto.ArtisanSearchPageResponse;
import com.sanaaty.sanaaty_back_end.users.search.service.ArtisanSearchService;

@RestController
@RequestMapping("/api/artisans")
public class ArtisanPublicProfileController {

    private final ArtisanProfileService artisanProfileService;
    private final ArtisanSearchService artisanSearchService;

    public ArtisanPublicProfileController(
            ArtisanProfileService artisanProfileService,
            ArtisanSearchService artisanSearchService) {
        this.artisanProfileService = artisanProfileService;
        this.artisanSearchService = artisanSearchService;
    }

    @GetMapping
    public ArtisanSearchPageResponse search(
            @RequestParam(required = false) UUID tradeId,
            @RequestParam(required = false) UUID specialtyId,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        if (latitude == null && longitude == null && radiusKm == null) {
            return artisanSearchService.search(tradeId, specialtyId, keyword, city, page, size);
        }
        return artisanSearchService.search(
                tradeId, specialtyId, keyword, city, latitude, longitude, radiusKm, page, size);
    }

    @GetMapping("/{artisanId}")
    public ArtisanPublicResponse getPublicProfile(@PathVariable UUID artisanId) {
        return artisanProfileService.getPublicProfile(artisanId);
    }
}
