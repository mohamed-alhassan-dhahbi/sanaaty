package com.sanaaty.sanaaty_back_end.favorites.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sanaaty.sanaaty_back_end.favorites.entity.Favorite;

public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {

    Optional<Favorite> findByCustomer_IdAndProduct_Id(UUID customerId, UUID productId);

    Optional<Favorite> findByCustomer_IdAndShop_Id(UUID customerId, UUID shopId);

    Optional<Favorite> findByCustomer_IdAndArtisanTarget_Id(UUID customerId, UUID artisanId);

    Optional<Favorite> findByArtisanOwner_IdAndProduct_Id(UUID artisanOwnerId, UUID productId);

    Optional<Favorite> findByArtisanOwner_IdAndShop_Id(UUID artisanOwnerId, UUID shopId);

    Optional<Favorite> findByArtisanOwner_IdAndArtisanTarget_Id(UUID artisanOwnerId, UUID artisanId);

    @EntityGraph(attributePaths = { "product", "shop", "artisanTarget" })
    List<Favorite> findAllByCustomer_IdOrderByCreatedAtDesc(UUID customerId);

    @EntityGraph(attributePaths = { "product", "shop", "artisanTarget" })
    List<Favorite> findAllByArtisanOwner_IdOrderByCreatedAtDesc(UUID artisanOwnerId);

    long deleteByIdAndCustomer_Id(UUID favoriteId, UUID customerId);

    long deleteByIdAndArtisanOwner_Id(UUID favoriteId, UUID artisanOwnerId);

    @Modifying
    @Query(value = """
            INSERT INTO favorites (
                customer_id,
                artisan_owner_id,
                product_id,
                shop_id,
                artisan_id
            )
            VALUES (
                :customerId,
                :artisanOwnerId,
                :productId,
                :shopId,
                :artisanId
            )
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    int insertIfAbsent(
            @Param("customerId") UUID customerId,
            @Param("artisanOwnerId") UUID artisanOwnerId,
            @Param("productId") UUID productId,
            @Param("shopId") UUID shopId,
            @Param("artisanId") UUID artisanId);
}
