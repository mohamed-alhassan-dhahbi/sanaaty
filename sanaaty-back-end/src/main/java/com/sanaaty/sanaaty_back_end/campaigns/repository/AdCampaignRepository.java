package com.sanaaty.sanaaty_back_end.campaigns.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sanaaty.sanaaty_back_end.campaigns.entity.AdCampaign;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignStatus;

public interface AdCampaignRepository extends JpaRepository<AdCampaign, UUID> {

    List<AdCampaign> findAllByShop_IdOrderByCreatedAtDesc(UUID shopId);

    Optional<AdCampaign> findByIdAndShop_Id(UUID id, UUID shopId);

    Page<AdCampaign> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<AdCampaign> findAllByStatusOrderByCreatedAtDesc(CampaignStatus status, Pageable pageable);

    @Query("""
            select c from AdCampaign c
            where c.status = :activeStatus
              and c.endsAt <= :now
            """)
    List<AdCampaign> findExpiredActiveCampaigns(
            @Param("activeStatus") CampaignStatus activeStatus,
            @Param("now") Instant now);

    @Query("""
            select count(c) > 0 from AdCampaign c
            where c.product.id = :productId
              and c.status = :activeStatus
              and c.startsAt <= :now
              and c.endsAt > :now
            """)
    boolean existsCurrentlyActiveForProduct(
            @Param("productId") UUID productId,
            @Param("activeStatus") CampaignStatus activeStatus,
            @Param("now") Instant now);

    @Query("""
            select c from AdCampaign c
            join fetch c.shop s
            left join fetch s.ownerCustomer oc
            left join fetch s.ownerArtisan oa
            left join fetch c.product p
            where c.status = :activeStatus
              and c.startsAt <= :now
              and c.endsAt > :now
              and s.verificationStatus <> com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus.SUSPENDED
              and (
                (oc is not null and oc.status = com.sanaaty.sanaaty_back_end.users.enums.UserStatus.ACTIVE)
                or (oa is not null and oa.status = com.sanaaty.sanaaty_back_end.users.enums.UserStatus.ACTIVE)
              )
              and (
                c.targetType = com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignTargetType.SHOP
                or (
                  p is not null
                  and p.publicationStatus = com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus.ACTIVE
                  and p.moderationStatus in (
                    com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus.NORMAL,
                    com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus.REPORTED
                  )
                )
              )
            order by c.startsAt desc, c.id asc
            """)
    List<AdCampaign> findEligibleActiveCampaigns(
            @Param("activeStatus") CampaignStatus activeStatus,
            @Param("now") Instant now);
}
