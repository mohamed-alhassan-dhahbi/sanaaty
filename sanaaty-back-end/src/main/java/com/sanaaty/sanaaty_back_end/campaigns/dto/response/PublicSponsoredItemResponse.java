package com.sanaaty.sanaaty_back_end.campaigns.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.campaigns.entity.AdCampaign;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignTargetType;

public record PublicSponsoredItemResponse(
        UUID campaignId,
        CampaignTargetType targetType,
        UUID targetId,
        UUID shopId,
        String shopName,
        String title,
        boolean sponsored,
        String sponsoredLabel,
        Instant endsAt) {

    public static PublicSponsoredItemResponse from(AdCampaign campaign) {
        UUID targetId = campaign.getTargetType() == CampaignTargetType.PRODUCT
                ? campaign.getProduct().getId()
                : campaign.getShop().getId();
        return new PublicSponsoredItemResponse(
                campaign.getId(),
                campaign.getTargetType(),
                targetId,
                campaign.getShop().getId(),
                campaign.getShop().getTradeName(),
                campaign.getTitle(),
                true,
                CampaignResponse.SPONSORED_LABEL,
                campaign.getEndsAt());
    }
}
