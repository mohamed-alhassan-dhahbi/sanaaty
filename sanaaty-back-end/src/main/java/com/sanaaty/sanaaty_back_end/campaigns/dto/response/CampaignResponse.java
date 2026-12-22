package com.sanaaty.sanaaty_back_end.campaigns.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.campaigns.entity.AdCampaign;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignStatus;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignTargetType;

public record CampaignResponse(
        UUID id,
        UUID shopId,
        CampaignTargetType targetType,
        UUID productId,
        String title,
        BigDecimal budgetDt,
        Instant startsAt,
        Instant endsAt,
        CampaignStatus status,
        String sponsoredLabel,
        long impressionCount,
        long clickCount,
        Instant createdAt,
        Instant updatedAt) {

    public static final String SPONSORED_LABEL = "Sponsorisé";

    public static CampaignResponse from(AdCampaign campaign, long impressions, long clicks) {
        return new CampaignResponse(
                campaign.getId(),
                campaign.getShop().getId(),
                campaign.getTargetType(),
                campaign.getProduct() == null ? null : campaign.getProduct().getId(),
                campaign.getTitle(),
                campaign.getBudgetDt(),
                campaign.getStartsAt(),
                campaign.getEndsAt(),
                campaign.getStatus(),
                SPONSORED_LABEL,
                impressions,
                clicks,
                campaign.getCreatedAt(),
                campaign.getUpdatedAt());
    }
}
