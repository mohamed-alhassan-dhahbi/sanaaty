package com.sanaaty.sanaaty_back_end.shops.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.shops.entity.Shop;

public interface ShopRepository extends JpaRepository<Shop, UUID> {

    Optional<Shop> findByOwnerCustomer_Id(UUID ownerCustomerId);

    boolean existsByOwnerCustomer_Id(UUID ownerCustomerId);
}
