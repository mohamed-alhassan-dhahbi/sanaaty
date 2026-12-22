package com.sanaaty.sanaaty_back_end.campaigns.controller;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.campaigns.dto.request.CreateCampaignRequest;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.CampaignResponse;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.PublicSponsoredItemResponse;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignEventType;
import com.sanaaty.sanaaty_back_end.campaigns.service.CampaignService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/campaigns")
public class CampaignController {

    private final CampaignService campaignService;

    public CampaignController(CampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @GetMapping("/sponsored")
    public List<PublicSponsoredItemResponse> getActiveSponsoredItems() {
        return campaignService.getActiveSponsoredItems(Instant.now());
    }

    @PostMapping("/{campaignId}/events")
    public ResponseEntity<Void> recordEvent(
            @PathVariable UUID campaignId,
            @RequestParam CampaignEventType type) {
        campaignService.recordEvent(campaignId, type, Instant.now());
        return ResponseEntity.accepted().build();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<CampaignResponse> createCampaign(
            Authentication authentication,
            @Valid @RequestBody CreateCampaignRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(campaignService.createCampaign(authentication, request));
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public List<CampaignResponse> getMyCampaigns(Authentication authentication) {
        return campaignService.getMyCampaigns(authentication);
    }

    @PatchMapping("/{campaignId}/submit")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public CampaignResponse submitForApproval(
            Authentication authentication,
            @PathVariable UUID campaignId) {
        return campaignService.submitForApproval(authentication, campaignId);
    }
}
