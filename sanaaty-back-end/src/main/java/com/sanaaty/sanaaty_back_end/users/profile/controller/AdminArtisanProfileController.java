package com.sanaaty.sanaaty_back_end.users.profile.controller;

import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.users.profile.dto.request.ArtisanVerificationStatusRequest;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanVerificationStatusResponse;
import com.sanaaty.sanaaty_back_end.users.profile.service.ArtisanProfileService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin/artisans")
public class AdminArtisanProfileController {

    private final ArtisanProfileService artisanProfileService;

    public AdminArtisanProfileController(ArtisanProfileService artisanProfileService) {
        this.artisanProfileService = artisanProfileService;
    }

    @PatchMapping("/{artisanId}/verification-status")
    @PreAuthorize("hasRole('ADMIN')")
    public ArtisanVerificationStatusResponse updateVerificationStatus(
            @PathVariable UUID artisanId,
            @Valid @RequestBody ArtisanVerificationStatusRequest request) {
        return artisanProfileService.updateVerificationStatus(artisanId, request.verificationStatus());
    }
}
