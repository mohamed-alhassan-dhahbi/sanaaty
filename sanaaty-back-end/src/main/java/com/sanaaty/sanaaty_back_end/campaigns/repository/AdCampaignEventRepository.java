package com.sanaaty.sanaaty_back_end.campaigns.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.campaigns.entity.AdCampaignEvent;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignEventType;

public interface AdCampaignEventRepository extends JpaRepository<AdCampaignEvent, UUID> {

    long countByCampaign_IdAndEventType(UUID campaignId, CampaignEventType eventType);
}
