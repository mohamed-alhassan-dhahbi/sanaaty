package com.sanaaty.sanaaty_back_end.products.repository;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sanaaty.sanaaty_back_end.products.entity.Product;

public interface ProductRepository extends JpaRepository<Product, UUID> {

    @Query("""
            select distinct product
            from Product product
            join fetch product.category category
            join fetch product.shop shop
            left join fetch product.sellerCustomer sellerCustomer
            left join fetch product.sellerArtisan sellerArtisan
            left join fetch product.images
            where product.id = :productId
                and category.id in :activeCategoryIds
                and product.publicationStatus in :publicPublicationStatuses
                and product.moderationStatus in :publicModerationStatuses
                and shop.verificationStatus <> :suspendedShopStatus
                and (
                    (sellerCustomer is not null and sellerCustomer.status = :activeUserStatus)
                    or (sellerArtisan is not null and sellerArtisan.status = :activeUserStatus)
                )
            """)
    Optional<Product> findPublicProductById(
            @Param("productId") UUID productId,
            @Param("activeCategoryIds") Set<UUID> activeCategoryIds,
            @Param("publicPublicationStatuses") Set<ProductPublicationStatus> publicPublicationStatuses,
            @Param("publicModerationStatuses") Set<ProductModerationStatus> publicModerationStatuses,
            @Param("suspendedShopStatus") ShopVerificationStatus suspendedShopStatus,
            @Param("activeUserStatus") UserStatus activeUserStatus);

    @Query("""
            select product
            from Product product
            join product.category category
            join product.shop shop
            left join product.sellerCustomer sellerCustomer
            left join product.sellerArtisan sellerArtisan
            where category.id in :activeCategoryIds
                and product.publicationStatus in :publicPublicationStatuses
                and product.moderationStatus in :publicModerationStatuses
                and shop.verificationStatus <> :suspendedShopStatus
                and (
                    (sellerCustomer is not null and sellerCustomer.status = :activeUserStatus)
                    or (sellerArtisan is not null and sellerArtisan.status = :activeUserStatus)
                )
                and (:hasKeyword = false or
                    lower(product.name) like lower(concat('%', :keywordLike, '%')) escape '!'
                    or lower(coalesce(product.description, '')) like lower(concat('%', :keywordLike, '%')) escape '!'
                    or lower(coalesce(product.brand, '')) like lower(concat('%', :keywordLike, '%')) escape '!'
                    or lower(category.name) like lower(concat('%', :keywordLike, '%')) escape '!'
                    or lower(shop.tradeName) like lower(concat('%', :keywordLike, '%')) escape '!'
                )
                and (:categoryId is null or category.id = :categoryId)
                and (:minimumPrice is null or product.price >= :minimumPrice)
                and (:maximumPrice is null or product.price <= :maximumPrice)
                and (:condition is null or product.condition = :condition)
                and (:brand is null or lower(coalesce(product.brand, ''))
                    like lower(concat('%', :brandLike, '%')) escape '!')
                and (:availability is null or product.availabilityStatus = :availability)
                and (:sellerType is null or shop.sellerType = :sellerType)
                and (:city is null or lower(coalesce(shop.city, ''))
                    like lower(concat('%', :cityLike, '%')) escape '!')
                and (:shopId is null or shop.id = :shopId)
            order by
                case
                    when :sort = 'RELEVANCE' and :hasKeyword = true
                        and lower(product.name) = lower(:keyword) then 0
                    when :sort = 'RELEVANCE' and :hasKeyword = true
                        and lower(product.name) like lower(concat(:keywordLike, '%')) escape '!' then 1
                    when :sort = 'RELEVANCE' and :hasKeyword = true
                        and lower(category.name) = lower(:keyword) then 1
                    when :sort = 'RELEVANCE' then 2
                    else 3
                end,
                case when :sort = 'PRICE_ASC' then product.price end asc,
                case when :sort = 'PRICE_DESC' then product.price end desc,
                case when :sort = 'NAME_ASC' then lower(product.name) end asc,
                case when :sort = 'NEWEST' or :sort = 'RELEVANCE'
                    then product.createdAt end desc,
                product.id desc
            """)
    Page<Product> searchCatalog(
            @Param("activeCategoryIds") Set<UUID> activeCategoryIds,
            @Param("publicPublicationStatuses") Set<ProductPublicationStatus> publicPublicationStatuses,
            @Param("publicModerationStatuses") Set<ProductModerationStatus> publicModerationStatuses,
            @Param("suspendedShopStatus") ShopVerificationStatus suspendedShopStatus,
            @Param("activeUserStatus") UserStatus activeUserStatus,
            @Param("hasKeyword") boolean hasKeyword,
            @Param("keyword") String keyword,
            @Param("keywordLike") String keywordLike,
            @Param("categoryId") UUID categoryId,
            @Param("minimumPrice") java.math.BigDecimal minimumPrice,
            @Param("maximumPrice") java.math.BigDecimal maximumPrice,
            @Param("condition") ProductCondition condition,
            @Param("brand") String brand,
            @Param("brandLike") String brandLike,
            @Param("availability") ProductAvailabilityStatus availability,
            @Param("sellerType") SellerType sellerType,
            @Param("city") String city,
            @Param("cityLike") String cityLike,
            @Param("shopId") UUID shopId,
            @Param("sort") String sort,
            Pageable pageable);

    List<Product> findAllBySellerCustomer_IdOrderByCreatedAtDesc(UUID sellerCustomerId);

    List<Product> findAllBySellerArtisan_IdOrderByCreatedAtDesc(UUID sellerArtisanId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select product from Product product where product.id = :productId "
            + "and product.sellerCustomer.id = :sellerId")
    Optional<Product> findOwnedByCustomerForUpdate(
            @Param("productId") UUID productId,
            @Param("sellerId") UUID sellerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select product from Product product where product.id = :productId "
            + "and product.sellerArtisan.id = :sellerId")
    Optional<Product> findOwnedByArtisanForUpdate(
            @Param("productId") UUID productId,
            @Param("sellerId") UUID sellerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select product from Product product where product.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") UUID id);

    long countByPublicationStatus(ProductPublicationStatus publicationStatus);

    long countByModerationStatus(ProductModerationStatus moderationStatus);

    @Query(value = """
            select p from Product p
            join fetch p.category category
            join fetch p.shop shop
            where (:publicationStatus is null or p.publicationStatus = :publicationStatus)
              and (:moderationStatus is null or p.moderationStatus = :moderationStatus)
              and (:hasKeyword = false
                or lower(p.name) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(shop.tradeName, '')) like lower(concat('%', :keyword, '%'))
                or lower(category.name) like lower(concat('%', :keyword, '%')))
            order by p.createdAt desc, p.id desc
            """, countQuery = """
            select count(p) from Product p
            join p.category category
            join p.shop shop
            where (:publicationStatus is null or p.publicationStatus = :publicationStatus)
              and (:moderationStatus is null or p.moderationStatus = :moderationStatus)
              and (:hasKeyword = false
                or lower(p.name) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(shop.tradeName, '')) like lower(concat('%', :keyword, '%'))
                or lower(category.name) like lower(concat('%', :keyword, '%')))
            """)
    Page<Product> searchAdmin(
            @Param("publicationStatus") ProductPublicationStatus publicationStatus,
            @Param("moderationStatus") ProductModerationStatus moderationStatus,
            @Param("hasKeyword") boolean hasKeyword,
            @Param("keyword") String keyword,
            Pageable pageable);
}
