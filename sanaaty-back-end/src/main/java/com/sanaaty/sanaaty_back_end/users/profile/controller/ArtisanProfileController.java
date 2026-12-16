package com.sanaaty.sanaaty_back_end.users.profile.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanProfileRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanProfileResponse;
import com.sanaaty.sanaaty_back_end.users.profile.service.ArtisanProfileService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/artisans/me/profile")
public class ArtisanProfileController {

    private final ArtisanProfileService artisanProfileService;

    public ArtisanProfileController(ArtisanProfileService artisanProfileService) {
        this.artisanProfileService = artisanProfileService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ARTISAN')")
    public ArtisanProfileResponse getMyProfile(Authentication authentication) {
        return artisanProfileService.getMyProfile(authentication);
    }

    @PutMapping
    @PreAuthorize("hasRole('ARTISAN')")
    public ArtisanProfileResponse updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody ArtisanProfileRequest request) {
        return artisanProfileService.updateMyProfile(authentication, request);
    }
}
