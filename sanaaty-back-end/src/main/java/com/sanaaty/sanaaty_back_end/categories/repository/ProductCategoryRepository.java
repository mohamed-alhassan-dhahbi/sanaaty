package com.sanaaty.sanaaty_back_end.categories.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, UUID> {

    List<ProductCategory> findAllByActiveTrueOrderByNameAsc();

    List<ProductCategory> findAllByOrderByNameAsc();

    Optional<ProductCategory> findByIdAndActiveTrue(UUID id);

    boolean existsByParent_Id(UUID parentId);

    boolean existsByParentIsNullAndNameIgnoreCase(String name);

    boolean existsByParentIsNullAndNameIgnoreCaseAndIdNot(String name, UUID id);

    boolean existsByParent_IdAndNameIgnoreCase(UUID parentId, String name);

    boolean existsByParent_IdAndNameIgnoreCaseAndIdNot(UUID parentId, String name, UUID id);
}
