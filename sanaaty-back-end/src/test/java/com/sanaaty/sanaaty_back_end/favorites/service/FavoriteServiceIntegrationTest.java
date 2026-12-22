package com.sanaaty.sanaaty_back_end.favorites.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;
import com.sanaaty.sanaaty_back_end.favorites.dto.request.AddFavoriteRequest;
import com.sanaaty.sanaaty_back_end.favorites.dto.response.FavoriteResponse;
import com.sanaaty.sanaaty_back_end.favorites.enums.FavoriteTargetType;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@SpringBootTest
@Transactional
class FavoriteServiceIntegrationTest {

    @Autowired
    private FavoriteService favoriteService;

    @Autowired
    private ProductCategoryRepository categoryRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ArtisanRepository artisanRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductRepository productRepository;

    @Test
    void customerFavoritesAllPublicTargetTypesWithoutDuplicatesOrCrossAccountAccess() {
        Customer owner = createCustomer();
        Customer otherCustomer = createCustomer();
        Artisan artisanOwner = createArtisan();
        Artisan artisanTarget = createArtisan();
        Shop shop = createShop(owner);
        ProductCategory category = createCategory();
        Product product = createProduct(shop, owner, category, ProductPublicationStatus.ACTIVE);

        FavoriteResponse productFavorite = favoriteService.add(
                authentication(owner.getPhone(), "CUSTOMER"),
                request(FavoriteTargetType.PRODUCT, product.getId()));
        FavoriteResponse duplicateProductFavorite = favoriteService.add(
                authentication(owner.getPhone(), "CUSTOMER"),
                request(FavoriteTargetType.PRODUCT, product.getId()));
        FavoriteResponse shopFavorite = favoriteService.add(
                authentication(owner.getPhone(), "CUSTOMER"),
                request(FavoriteTargetType.SHOP, shop.getId()));
        FavoriteResponse artisanFavorite = favoriteService.add(
                authentication(owner.getPhone(), "CUSTOMER"),
                request(FavoriteTargetType.ARTISAN, artisanTarget.getId()));

        List<FavoriteResponse> ownerFavorites = favoriteService.getMyFavorites(
                authentication(owner.getPhone(), "CUSTOMER"));
        assertEquals(productFavorite.id(), duplicateProductFavorite.id());
        assertEquals(3, ownerFavorites.size());
        assertEquals(
                Set.of(FavoriteTargetType.PRODUCT, FavoriteTargetType.SHOP, FavoriteTargetType.ARTISAN),
                ownerFavorites.stream().map(FavoriteResponse::targetType).collect(Collectors.toSet()));
        assertEquals(List.of(), favoriteService.getMyFavorites(
                authentication(otherCustomer.getPhone(), "CUSTOMER")));

        assertEquals(
                HttpStatus.NOT_FOUND,
                assertThrows(
                        ResponseStatusException.class,
                        () -> favoriteService.remove(
                                authentication(otherCustomer.getPhone(), "CUSTOMER"),
                                productFavorite.id()))
                        .getStatusCode());

        FavoriteResponse artisanOwnedFavorite = favoriteService.add(
                authentication(artisanOwner.getPhone(), "ARTISAN"),
                request(FavoriteTargetType.PRODUCT, product.getId()));
        assertEquals(1, favoriteService.getMyFavorites(
                authentication(artisanOwner.getPhone(), "ARTISAN")).size());
        favoriteService.remove(
                authentication(artisanOwner.getPhone(), "ARTISAN"),
                artisanOwnedFavorite.id());
        assertTrue(favoriteService.getMyFavorites(
                authentication(artisanOwner.getPhone(), "ARTISAN")).isEmpty());
        assertEquals(3, favoriteService.getMyFavorites(
                authentication(owner.getPhone(), "CUSTOMER")).size());

        product.setPublicationStatus(ProductPublicationStatus.HIDDEN);
        productRepository.saveAndFlush(product);
        FavoriteResponse retainedFavorite = favoriteService.add(
                authentication(owner.getPhone(), "CUSTOMER"),
                request(FavoriteTargetType.PRODUCT, product.getId()));
        assertEquals(productFavorite.id(), retainedFavorite.id());
        assertTrue(favoriteService.getMyFavorites(authentication(owner.getPhone(), "CUSTOMER")).stream()
                .anyMatch(favorite -> favorite.targetType() == FavoriteTargetType.PRODUCT
                        && favorite.targetId().equals(product.getId())));

        Product hiddenProduct = createProduct(shop, owner, category, ProductPublicationStatus.HIDDEN);
        ResponseStatusException hiddenTarget = assertThrows(
                ResponseStatusException.class,
                () -> favoriteService.add(
                        authentication(owner.getPhone(), "CUSTOMER"),
                        request(FavoriteTargetType.PRODUCT, hiddenProduct.getId())));
        assertEquals(HttpStatus.NOT_FOUND, hiddenTarget.getStatusCode());

        Shop suspendedShop = createShop(otherCustomer);
        suspendedShop.setVerificationStatus(ShopVerificationStatus.SUSPENDED);
        shopRepository.saveAndFlush(suspendedShop);
        ResponseStatusException suspendedTarget = assertThrows(
                ResponseStatusException.class,
                () -> favoriteService.add(
                        authentication(owner.getPhone(), "CUSTOMER"),
                        request(FavoriteTargetType.SHOP, suspendedShop.getId())));
        assertEquals(HttpStatus.NOT_FOUND, suspendedTarget.getStatusCode());

        Artisan inactiveArtisan = createArtisan();
        inactiveArtisan.setStatus(UserStatus.INACTIVE);
        artisanRepository.saveAndFlush(inactiveArtisan);
        ResponseStatusException inactiveTarget = assertThrows(
                ResponseStatusException.class,
                () -> favoriteService.add(
                        authentication(owner.getPhone(), "CUSTOMER"),
                        request(FavoriteTargetType.ARTISAN, inactiveArtisan.getId())));
        assertEquals(HttpStatus.NOT_FOUND, inactiveTarget.getStatusCode());

        assertEquals(artisanFavorite.targetId(), ownerFavorites.stream()
                .filter(favorite -> favorite.targetType() == FavoriteTargetType.ARTISAN)
                .findFirst()
                .orElseThrow()
                .targetId());
        assertEquals(shop.getId(), shopFavorite.targetId());
    }

    private AddFavoriteRequest request(FavoriteTargetType type, UUID targetId) {
        return new AddFavoriteRequest(type, targetId);
    }

    private UsernamePasswordAuthenticationToken authentication(String phone, String role) {
        return new UsernamePasswordAuthenticationToken(
                phone,
                "unused",
                List.of(new SimpleGrantedAuthority("ROLE_" + role)));
    }

    private Customer createCustomer() {
        Customer customer = new Customer();
        customer.setFirstName("Favorite");
        customer.setLastName("Customer");
        customer.setPhone("+216" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
        customer.setPasswordHash("encoded-test-password");
        customer.setStatus(UserStatus.ACTIVE);
        return customerRepository.saveAndFlush(customer);
    }

    private Artisan createArtisan() {
        Artisan artisan = new Artisan();
        artisan.setFirstName("Favorite");
        artisan.setLastName("Artisan");
        artisan.setPhone("+216" + UUID.randomUUID().toString().replace("-", "").substring(0, 10));
        artisan.setPasswordHash("encoded-test-password");
        artisan.setStatus(UserStatus.ACTIVE);
        return artisanRepository.saveAndFlush(artisan);
    }

    private Shop createShop(Customer owner) {
        Shop shop = new Shop();
        shop.setOwnerCustomer(owner);
        shop.setTradeName("Favorite shop " + UUID.randomUUID());
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        return shopRepository.saveAndFlush(shop);
    }

    private ProductCategory createCategory() {
        ProductCategory category = new ProductCategory();
        category.setName("Favorite category " + UUID.randomUUID());
        category.setActive(true);
        return categoryRepository.saveAndFlush(category);
    }

    private Product createProduct(
            Shop shop,
            Customer owner,
            ProductCategory category,
            ProductPublicationStatus publicationStatus) {
        Product product = new Product();
        product.setShop(shop);
        product.setSellerCustomer(owner);
        product.setCategory(category);
        product.setName("Favorite product " + UUID.randomUUID());
        product.setPrice(new BigDecimal("25.00"));
        product.setCondition(ProductCondition.NEUF);
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        product.setPublicationStatus(publicationStatus);
        product.setModerationStatus(ProductModerationStatus.NORMAL);
        return productRepository.saveAndFlush(product);
    }
}
