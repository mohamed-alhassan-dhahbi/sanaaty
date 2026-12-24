package com.sanaaty.sanaaty_back_end.campaigns.controller;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.admin.dto.response.AdminPageResponse;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.CampaignResponse;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignStatus;
import com.sanaaty.sanaaty_back_end.campaigns.service.CampaignService;

@RestController
@RequestMapping("/api/admin/campaigns")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCampaignController {

    private final CampaignService campaignService;

    public AdminCampaignController(CampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @GetMapping
    public AdminPageResponse<CampaignResponse> list(
            @RequestParam(required = false) CampaignStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return campaignService.listAdminCampaigns(status, page, size);
    }

    @PatchMapping("/{campaignId}/approve")
    public CampaignResponse approve(@PathVariable UUID campaignId) {
        return campaignService.approveCampaign(campaignId, Instant.now());
    }

    @PatchMapping("/{campaignId}/suspend")
    public CampaignResponse suspend(@PathVariable UUID campaignId) {
        return campaignService.suspendCampaign(campaignId, Instant.now());
    }

    @PatchMapping("/{campaignId}/end")
    public CampaignResponse end(@PathVariable UUID campaignId) {
        return campaignService.endCampaign(campaignId, Instant.now());
    }

    @PostMapping("/expire")
    public Map<String, Integer> expireEndedCampaigns() {
        return Map.of("expiredCount", campaignService.expireEndedCampaigns(Instant.now()));
    }
}
