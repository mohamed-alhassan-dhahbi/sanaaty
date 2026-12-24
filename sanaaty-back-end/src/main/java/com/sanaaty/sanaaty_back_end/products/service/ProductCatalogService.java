package com.sanaaty.sanaaty_back_end.products.service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.service.ProductCategoryService;
import com.sanaaty.sanaaty_back_end.geo.validation.GeoCoordinateValidator;
import com.sanaaty.sanaaty_back_end.geo.validation.GeoSearchCriteria;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductCatalogItemResponse;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductCatalogPageResponse;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductDetailResponse;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCatalogSort;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

@Service
public class ProductCatalogService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_FILTER_LENGTH = 100;

    private static final Set<ProductPublicationStatus> PUBLIC_PUBLICATION_STATUSES =
            Set.of(ProductPublicationStatus.ACTIVE, ProductPublicationStatus.SOLD);
    private static final Set<ProductModerationStatus> PUBLIC_MODERATION_STATUSES =
            Set.of(ProductModerationStatus.NORMAL, ProductModerationStatus.REPORTED);

    private final ProductRepository productRepository;
    private final ProductCategoryService categoryService;
    private final ShopRepository shopRepository;

    public ProductCatalogService(
            ProductRepository productRepository,
            ProductCategoryService categoryService,
            ShopRepository shopRepository) {
        this.productRepository = productRepository;
        this.categoryService = categoryService;
        this.shopRepository = shopRepository;
    }

    @Transactional(readOnly = true)
    public ProductCatalogPageResponse search(
            String keyword,
            UUID categoryId,
            BigDecimal minimumPrice,
            BigDecimal maximumPrice,
            ProductCondition condition,
            String brand,
            ProductAvailabilityStatus availability,
            SellerType sellerType,
            String city,
            ProductCatalogSort sort,
            int page,
            int size) {
        return search(
                keyword, categoryId, minimumPrice, maximumPrice, condition, brand,
                availability, sellerType, city, null, null, null, sort, page, size);
    }

    @Transactional(readOnly = true)
    public ProductCatalogPageResponse search(
            String keyword,
            UUID categoryId,
            BigDecimal minimumPrice,
            BigDecimal maximumPrice,
            ProductCondition condition,
            String brand,
            ProductAvailabilityStatus availability,
            SellerType sellerType,
            String city,
            Double latitude,
            Double longitude,
            Double radiusKm,
            ProductCatalogSort sort,
            int page,
            int size) {
        return search(
                keyword, categoryId, minimumPrice, maximumPrice, condition, brand,
                availability, sellerType, city, latitude, longitude, radiusKm, null, sort, page, size);
    }

    @Transactional(readOnly = true)
    public ProductCatalogPageResponse search(
            String keyword,
            UUID categoryId,
            BigDecimal minimumPrice,
            BigDecimal maximumPrice,
            ProductCondition condition,
            String brand,
            ProductAvailabilityStatus availability,
            SellerType sellerType,
            String city,
            Double latitude,
            Double longitude,
            Double radiusKm,
            UUID shopId,
            ProductCatalogSort sort,
            int page,
            int size) {
        validatePagination(page, size);
        validatePrice(minimumPrice, "minimumPrice");
        validatePrice(maximumPrice, "maximumPrice");
        if (minimumPrice != null && maximumPrice != null
                && minimumPrice.compareTo(maximumPrice) > 0) {
            throw badRequest("minimumPrice must not exceed maximumPrice.");
        }

        GeoSearchCriteria geoCriteria = GeoCoordinateValidator.validateSearch(latitude, longitude, radiusKm);
        String normalizedKeyword = normalizeFilter(keyword, "keyword");
        String normalizedBrand = normalizeFilter(brand, "brand");
        String normalizedCity = normalizeFilter(city, "city");
        ProductCatalogSort effectiveSort = sort != null
                ? sort
                : normalizedKeyword == null ? ProductCatalogSort.NEWEST : ProductCatalogSort.RELEVANCE;

        Set<UUID> activeCategoryIds = categoryService.getActiveCategories().stream()
                .map(category -> category.id())
                .collect(Collectors.toSet());
        if (categoryId != null && !activeCategoryIds.contains(categoryId)) {
            throw badRequest("categoryId must refer to an active category.");
        }
        if (activeCategoryIds.isEmpty()) {
            return ProductCatalogPageResponse.from(Page.empty(PageRequest.of(page, size)));
        }

        if (geoCriteria == null) {
            Page<ProductCatalogItemResponse> results = productRepository.searchCatalog(
                            activeCategoryIds,
                            PUBLIC_PUBLICATION_STATUSES,
                            PUBLIC_MODERATION_STATUSES,
                            ShopVerificationStatus.SUSPENDED,
                            UserStatus.ACTIVE,
                            normalizedKeyword != null,
                            normalizedKeyword == null ? "" : normalizedKeyword,
                            escapeLike(normalizedKeyword == null ? "" : normalizedKeyword),
                            categoryId,
                            minimumPrice,
                            maximumPrice,
                            condition,
                            normalizedBrand,
                            escapeLike(normalizedBrand),
                            availability,
                            sellerType,
                            normalizedCity,
                            escapeLike(normalizedCity),
                            shopId,
                            effectiveSort.name(),
                            PageRequest.of(page, size))
                    .map(ProductCatalogItemResponse::from);
            return ProductCatalogPageResponse.from(results);
        }

        Map<UUID, Double> distanceByShopId = new LinkedHashMap<>();
        for (Object[] row : shopRepository.findNearbyPublicIdsAndDistances(
                geoCriteria.latitude(),
                geoCriteria.longitude(),
                geoCriteria.radiusMeters())) {
            UUID nearbyShopId = (UUID) row[0];
            Double distanceMeters = ((Number) row[1]).doubleValue();
            distanceByShopId.put(nearbyShopId, GeoCoordinateValidator.roundDistanceKm(distanceMeters));
        }
        if (distanceByShopId.isEmpty()) {
            return ProductCatalogPageResponse.from(Page.empty(PageRequest.of(page, size)));
        }

        Page<Product> matching = productRepository.searchCatalog(
                activeCategoryIds,
                PUBLIC_PUBLICATION_STATUSES,
                PUBLIC_MODERATION_STATUSES,
                ShopVerificationStatus.SUSPENDED,
                UserStatus.ACTIVE,
                normalizedKeyword != null,
                normalizedKeyword == null ? "" : normalizedKeyword,
                escapeLike(normalizedKeyword == null ? "" : normalizedKeyword),
                categoryId,
                minimumPrice,
                maximumPrice,
                condition,
                normalizedBrand,
                escapeLike(normalizedBrand),
                availability,
                sellerType,
                normalizedCity,
                escapeLike(normalizedCity),
                shopId,
                effectiveSort.name(),
                PageRequest.of(0, 1000));

        List<ProductCatalogItemResponse> filtered = matching.getContent().stream()
                .filter(product -> distanceByShopId.containsKey(product.getShop().getId()))
                .map(product -> ProductCatalogItemResponse.from(
                        product, distanceByShopId.get(product.getShop().getId())))
                .toList();

        if (sort == null && normalizedKeyword == null) {
            filtered = filtered.stream()
                    .sorted(Comparator
                            .comparingDouble((ProductCatalogItemResponse item) ->
                                    item.distanceKm() == null ? Double.MAX_VALUE : item.distanceKm())
                            .thenComparing(ProductCatalogItemResponse::id))
                    .toList();
        }

        PageRequest pageable = PageRequest.of(page, size);
        int start = (int) Math.min(pageable.getOffset(), filtered.size());
        int end = Math.min(start + pageable.getPageSize(), filtered.size());
        return ProductCatalogPageResponse.from(new PageImpl<>(filtered.subList(start, end), pageable, filtered.size()));
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getProductDetails(UUID productId) {
        return getProductDetails(productId, null, null);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getProductDetails(UUID productId, Double latitude, Double longitude) {
        GeoCoordinateValidator.validate(latitude, longitude);
        Set<UUID> activeCategoryIds = categoryService.getActiveCategories().stream()
                .map(category -> category.id())
                .collect(Collectors.toSet());
        if (activeCategoryIds.isEmpty()) {
            throw notFound();
        }

        Product product = productRepository.findPublicProductById(
                        productId,
                        activeCategoryIds,
                        PUBLIC_PUBLICATION_STATUSES,
                        PUBLIC_MODERATION_STATUSES,
                        ShopVerificationStatus.SUSPENDED,
                        UserStatus.ACTIVE)
                .orElseThrow(this::notFound);

        Double distanceKm = null;
        if (latitude != null && longitude != null) {
            Double distanceMeters = shopRepository.computeDistanceMeters(
                    product.getShop().getId(), latitude, longitude);
            distanceKm = GeoCoordinateValidator.roundDistanceKm(distanceMeters);
        }
        return ProductDetailResponse.from(product, distanceKm);
    }

    private void validatePagination(int page, int size) {
        if (page < 0) {
            throw badRequest("page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw badRequest("size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }
    }

    private void validatePrice(BigDecimal price, String name) {
        if (price == null) {
            return;
        }
        int integerDigits = Math.max(0, price.precision() - price.scale());
        if (price.signum() < 0 || price.scale() > 2 || integerDigits > 10) {
            throw badRequest(name + " must be a non-negative amount with at most 10 integer and 2 decimal digits.");
        }
    }

    private String normalizeFilter(String value, String name) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String normalized = value.trim();
        if (normalized.length() > MAX_FILTER_LENGTH) {
            throw badRequest(name + " must not exceed " + MAX_FILTER_LENGTH + " characters.");
        }
        return normalized;
    }

    private String escapeLike(String value) {
        return value == null ? null : value.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found.");
    }
}
