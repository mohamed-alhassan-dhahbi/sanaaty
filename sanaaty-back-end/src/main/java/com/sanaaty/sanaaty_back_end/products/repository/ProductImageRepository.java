package com.sanaaty.sanaaty_back_end.products.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.products.entity.ProductImage;

public interface ProductImageRepository extends JpaRepository<ProductImage, UUID> {

    Optional<ProductImage> findByIdAndProduct_Id(UUID imageId, UUID productId);

    List<ProductImage> findAllByProduct_IdOrderBySortOrderAsc(UUID productId);
}
