package com.sanaaty.sanaaty_back_end.products.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;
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
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@SpringBootTest
@Transactional
class ProductCatalogServiceIntegrationTest {

    @Autowired
    private ProductCatalogService catalogService;

    @Autowired
    private ProductCategoryRepository categoryRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductRepository productRepository;

    @Test
    void filtersPublicProductsAndKeepsSoldListingsVisibleAsUnavailable() {
        ProductCategory category = createCategory("Electronics", true, null);
        Shop shop = createShop(SellerType.BOUTIQUE, "Tunis");
        Product active = createProduct(
                shop, category, "Acer Laptop", "Acer", "450.00",
                ProductPublicationStatus.ACTIVE, ProductModerationStatus.NORMAL);
        active.setSponsored(true);
        productRepository.saveAndFlush(active);
        Product sold = createProduct(
                shop, category, "Acer Monitor", "Acer", "700.00",
                ProductPublicationStatus.SOLD, ProductModerationStatus.REPORTED);
        createProduct(
                shop, category, "Acer Paused", "Acer", "550.00",
                ProductPublicationStatus.PAUSED, ProductModerationStatus.NORMAL);

        ProductCatalogPageResponse response = catalogService.search(
                "acer",
                category.getId(),
                new BigDecimal("400"),
                new BigDecimal("800"),
                ProductCondition.NEUF,
                "ACER",
                ProductAvailabilityStatus.IN_STOCK,
                SellerType.BOUTIQUE,
                "uni",
                ProductCatalogSort.RELEVANCE,
                0,
                20);

        assertEquals(2, response.totalElements());
        assertEquals(2, response.content().size());
        ProductCatalogItemResponse activeItem = response.content().stream()
                .filter(item -> item.id().equals(active.getId()))
                .findFirst()
                .orElseThrow();
        ProductCatalogItemResponse soldItem = response.content().stream()
                .filter(item -> item.id().equals(sold.getId()))
                .findFirst()
                .orElseThrow();
        assertTrue(activeItem.available());
        assertTrue(activeItem.sponsored());
        assertEquals(ProductPublicationStatus.SOLD, soldItem.publicationStatus());
        assertFalse(soldItem.available());
        assertEquals("Tunis", soldItem.city());
    }

    @Test
    void filtersPublicCatalogByShop() {
        ProductCategory category = createCategory("Shop filter", true, null);
        Shop firstShop = createShop(SellerType.BOUTIQUE, "Tunis");
        Shop secondShop = createShop(SellerType.BOUTIQUE, "Sousse");
        Product firstProduct = createProduct(
                firstShop, category, "First shop item", "Brand", "10.00",
                ProductPublicationStatus.ACTIVE, ProductModerationStatus.NORMAL);
        createProduct(
                secondShop, category, "Second shop item", "Brand", "20.00",
                ProductPublicationStatus.ACTIVE, ProductModerationStatus.NORMAL);

        ProductCatalogPageResponse response = catalogService.search(
                null, null, null, null, null, null, null, null, null,
                null, null, null, firstShop.getId(),
                ProductCatalogSort.NEWEST, 0, 20);

        assertEquals(1, response.totalElements());
        assertEquals(firstProduct.getId(), response.content().get(0).id());
    }

    @Test
    void sortsAndPaginatesResultsAndExcludesCategoriesUnderInactiveAncestors() {
        ProductCategory parent = createCategory("Inactive parent", false, null);
        ProductCategory child = createCategory("Active child", true, parent);
        Shop shop = createShop(SellerType.ARTISAN, "Sfax");
        createProduct(
                shop, child, "Hidden category product", "Brand", "1.00",
                ProductPublicationStatus.ACTIVE, ProductModerationStatus.NORMAL);

        ProductCategory visibleCategory = createCategory("Visible category", true, null);
        Product lowPrice = createProduct(
                shop, visibleCategory, "Low price", "Brand", "10.00",
                ProductPublicationStatus.ACTIVE, ProductModerationStatus.NORMAL);
        createProduct(
                shop, visibleCategory, "High price", "Brand", "20.00",
                ProductPublicationStatus.ACTIVE, ProductModerationStatus.NORMAL);

        ProductCatalogPageResponse firstPage = catalogService.search(
                null, null, null, null, null, null, null, null, null,
                ProductCatalogSort.PRICE_ASC, 0, 1);
        ProductCatalogPageResponse secondPage = catalogService.search(
                null, null, null, null, null, null, null, null, null,
                ProductCatalogSort.PRICE_ASC, 1, 1);

        assertEquals(2, firstPage.totalElements());
        assertEquals(lowPrice.getId(), firstPage.content().get(0).id());
        assertEquals(2, firstPage.totalPages());
        assertEquals(1, secondPage.content().size());
        assertTrue(secondPage.last());
    }

    @Test
    void returnsDetailedPublicFieldsAndHidesProductsUnderReview() {
        ProductCategory category = createCategory("Tools", true, null);
        Shop shop = createShop(SellerType.BOUTIQUE, "Tunis");
        Product product = createProduct(
                shop, category, "Drill", "Brand", "125.50",
                ProductPublicationStatus.ACTIVE, ProductModerationStatus.NORMAL);
        product.setSponsored(true);
        productRepository.saveAndFlush(product);

        ProductDetailResponse response = catalogService.getProductDetails(product.getId());

        assertEquals(product.getId(), response.id());
        assertEquals(category.getName(), response.categoryName());
        assertEquals(new BigDecimal("125.50"), response.price());
        assertEquals(ProductCondition.NEUF, response.condition());
        assertEquals(ProductAvailabilityStatus.IN_STOCK, response.availabilityStatus());
        assertTrue(response.available());
        assertTrue(response.sponsored());
        assertEquals("Tunis", response.seller().city());
        assertTrue(response.seller().verified());
        assertEquals(ShopVerificationStatus.VERIFIED, response.seller().verificationStatus());

        product.setModerationStatus(ProductModerationStatus.UNDER_REVIEW);
        productRepository.saveAndFlush(product);
        ResponseStatusException hiddenProduct = assertThrows(
                ResponseStatusException.class,
                () -> catalogService.getProductDetails(product.getId()));
        assertEquals(HttpStatus.NOT_FOUND, hiddenProduct.getStatusCode());
    }

    private ProductCategory createCategory(String name, boolean active, ProductCategory parent) {
        ProductCategory category = new ProductCategory();
        category.setName(name + " " + UUID.randomUUID());
        category.setActive(active);
        category.setParent(parent);
        return categoryRepository.saveAndFlush(category);
    }

    private Shop createShop(SellerType sellerType, String city) {
        Customer owner = new Customer();
        owner.setFirstName("Test");
        owner.setLastName("Seller");
        owner.setPhone("+216" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
        owner.setPasswordHash("encoded-test-password");
        owner.setStatus(UserStatus.ACTIVE);
        owner = customerRepository.saveAndFlush(owner);

        Shop shop = new Shop();
        shop.setOwnerCustomer(owner);
        shop.setSellerType(sellerType);
        shop.setTradeName("Test shop " + UUID.randomUUID());
        shop.setCity(city);
        shop.setVerified(true);
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        return shopRepository.saveAndFlush(shop);
    }

    private Product createProduct(
            Shop shop,
            ProductCategory category,
            String name,
            String brand,
            String price,
            ProductPublicationStatus publicationStatus,
            ProductModerationStatus moderationStatus) {
        Product product = new Product();
        product.setShop(shop);
        product.setSellerCustomer(shop.getOwnerCustomer());
        product.setCategory(category);
        product.setName(name);
        product.setBrand(brand);
        product.setPrice(new BigDecimal(price));
        product.setCondition(ProductCondition.NEUF);
        product.setPublicationStatus(publicationStatus);
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        product.setModerationStatus(moderationStatus);
        return productRepository.saveAndFlush(product);
    }
}
