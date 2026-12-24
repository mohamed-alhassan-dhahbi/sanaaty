package com.sanaaty.sanaaty_back_end.shops.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;

public interface ShopRepository extends JpaRepository<Shop, UUID>, JpaSpecificationExecutor<Shop> {

    Optional<Shop> findByOwnerCustomer_Id(UUID ownerCustomerId);

    Optional<Shop> findByOwnerArtisan_Id(UUID ownerArtisanId);

    boolean existsByOwnerCustomer_Id(UUID ownerCustomerId);

    boolean existsByOwnerArtisan_Id(UUID ownerArtisanId);

    long countByVerificationStatus(ShopVerificationStatus verificationStatus);

    @Query(value = """
            SELECT s.id,
                   ST_Distance(
                       s.location,
                       ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography
                   ) AS distance_meters
            FROM shops s
            LEFT JOIN customers oc ON oc.id = s.owner_customer_id
            LEFT JOIN artisans oa ON oa.id = s.owner_artisan_id
            WHERE s.verification_status <> 'SUSPENDED'
              AND (
                    (s.owner_customer_id IS NOT NULL AND oc.status = 'ACTIVE')
                    OR (s.owner_artisan_id IS NOT NULL AND oa.status = 'ACTIVE')
                  )
              AND s.location IS NOT NULL
              AND ST_DWithin(
                    s.location,
                    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography,
                    :radiusMeters
                  )
            ORDER BY distance_meters ASC, s.id ASC
            """, nativeQuery = true)
    List<Object[]> findNearbyPublicIdsAndDistances(
            @Param("latitude") double latitude,
            @Param("longitude") double longitude,
            @Param("radiusMeters") double radiusMeters);

    @Query(value = """
            SELECT ST_Distance(
                       s.location,
                       ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography
                   )
            FROM shops s
            WHERE s.id = :shopId
              AND s.location IS NOT NULL
            """, nativeQuery = true)
    Double computeDistanceMeters(
            @Param("shopId") UUID shopId,
            @Param("latitude") double latitude,
            @Param("longitude") double longitude);

    @Query(value = """
            select s from Shop s
            left join fetch s.ownerCustomer oc
            left join fetch s.ownerArtisan oa
            where (:verificationStatus is null or s.verificationStatus = :verificationStatus)
              and (:hasKeyword = false
                or lower(s.tradeName) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(s.city, '')) like lower(concat('%', :keyword, '%')))
            order by s.createdAt desc, s.id desc
            """, countQuery = """
            select count(s) from Shop s
            where (:verificationStatus is null or s.verificationStatus = :verificationStatus)
              and (:hasKeyword = false
                or lower(s.tradeName) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(s.city, '')) like lower(concat('%', :keyword, '%')))
            """)
    Page<Shop> searchAdmin(
            @Param("verificationStatus") ShopVerificationStatus verificationStatus,
            @Param("hasKeyword") boolean hasKeyword,
            @Param("keyword") String keyword,
            Pageable pageable);
}
