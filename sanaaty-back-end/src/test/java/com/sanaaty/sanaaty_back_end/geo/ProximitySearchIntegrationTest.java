package com.sanaaty.sanaaty_back_end.geo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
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
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductCatalogPageResponse;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductDetailResponse;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.shops.dto.response.ShopSearchPageResponse;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.shops.service.ShopProfileService;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;
import com.sanaaty.sanaaty_back_end.users.search.dto.ArtisanSearchPageResponse;
import com.sanaaty.sanaaty_back_end.users.search.service.ArtisanSearchService;

@SpringBootTest
@Transactional
class ProximitySearchIntegrationTest {

    // Tunis centre
    private static final double TUNIS_LAT = 36.8065;
    private static final double TUNIS_LON = 10.1815;

    // Ariana (~7 km north)
    private static final double ARIANA_LAT = 36.8665;
    private static final double ARIANA_LON = 10.1647;

    // Sousse (~120 km south)
    private static final double SOUSSE_LAT = 35.8256;
    private static final double SOUSSE_LON = 10.6370;

    @Autowired
    private ArtisanRepository artisanRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductCategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ArtisanSearchService artisanSearchService;

    @Autowired
    private ShopProfileService shopProfileService;

    @Autowired
    private ProductCatalogService productCatalogService;

    @Test
    void searchesArtisansByRadiusAndFallsBackToManualCityWithoutGps() {
        Artisan near = persistArtisan("+21621000001", "Near", "Tunis", TUNIS_LAT, TUNIS_LON);
        Artisan mid = persistArtisan("+21621000002", "Mid", "Ariana", ARIANA_LAT, ARIANA_LON);
        Artisan far = persistArtisan("+21621000003", "Far", "Sousse", SOUSSE_LAT, SOUSSE_LON);

        ArtisanSearchPageResponse within15Km = artisanSearchService.search(
                null, null, null, null, TUNIS_LAT, TUNIS_LON, 15.0, 0, 20);

        assertEquals(2, within15Km.totalElements());
        assertEquals(near.getId(), within15Km.content().get(0).id());
        assertEquals(0.0, within15Km.content().get(0).distanceKm());
        assertEquals(mid.getId(), within15Km.content().get(1).id());
        assertTrue(within15Km.content().get(1).distanceKm() > 5.0);
        assertTrue(within15Km.content().get(1).distanceKm() < 10.0);

        ArtisanSearchPageResponse widened = artisanSearchService.search(
                null, null, null, null, TUNIS_LAT, TUNIS_LON, 150.0, 0, 20);
        assertEquals(3, widened.totalElements());
        assertEquals(far.getId(), widened.content().get(2).id());

        // Manual city search when client declines geolocation
        ArtisanSearchPageResponse manualCity = artisanSearchService.search(
                null, null, null, "Sousse", 0, 20);
        assertEquals(1, manualCity.totalElements());
        assertEquals(far.getId(), manualCity.content().get(0).id());
        assertNull(manualCity.content().get(0).distanceKm());
    }

    @Test
    void searchesShopsAndProductsByRadiusAndComputesDetailDistance() {
        Shop nearShop = persistShop("+21622000001", "Atelier Tunis", "Tunis", "Centre Ville", TUNIS_LAT, TUNIS_LON);
        Shop farShop = persistShop("+21622000002", "Atelier Sousse", "Sousse", "Medina", SOUSSE_LAT, SOUSSE_LON);
        persistSuspendedShop("+21622000003", "Hidden Tunis", "Tunis", TUNIS_LAT, TUNIS_LON);

        ShopSearchPageResponse nearbyShops = shopProfileService.searchPublicShops(
                null, null, TUNIS_LAT, TUNIS_LON, 10.0, 0, 20);
        assertEquals(1, nearbyShops.totalElements());
        assertEquals(nearShop.getId(), nearbyShops.content().get(0).id());
        assertEquals(0.0, nearbyShops.content().get(0).distanceKm());

        // Manual city fallback without coordinates
        ShopSearchPageResponse manualShops = shopProfileService.searchPublicShops(
                null, "Sousse", null, null, null, 0, 20);
        assertEquals(1, manualShops.totalElements());
        assertEquals(farShop.getId(), manualShops.content().get(0).id());
        assertNull(manualShops.content().get(0).distanceKm());

        ProductCategory category = new ProductCategory();
        category.setName("Outillage Geo " + UUID.randomUUID());
        category.setActive(true);
        category = categoryRepository.saveAndFlush(category);

        Product nearProduct = persistProduct(nearShop, category, "Perceuse Tunis");
        persistProduct(farShop, category, "Perceuse Sousse");

        ProductCatalogPageResponse nearbyProducts = productCatalogService.search(
                null, category.getId(), null, null, null, null, null, null, null,
                TUNIS_LAT, TUNIS_LON, 20.0, null, 0, 20);
        assertEquals(1, nearbyProducts.totalElements());
        assertEquals(nearProduct.getId(), nearbyProducts.content().get(0).id());
        assertNotNull(nearbyProducts.content().get(0).distanceKm());

        ProductDetailResponse detailWithGeo = productCatalogService.getProductDetails(
                nearProduct.getId(), ARIANA_LAT, ARIANA_LON);
        assertNotNull(detailWithGeo.distanceKm());
        assertTrue(detailWithGeo.distanceKm() > 5.0);

        ProductDetailResponse detailWithoutGeo = productCatalogService.getProductDetails(nearProduct.getId());
        assertNull(detailWithoutGeo.distanceKm());
    }

    @Test
    void handlesUnavailablePositionEmptyRadiusWideningAndInvalidBounds() {
        Artisan withCoords = persistArtisan("+21623000001", "WithGeo", "Sousse", SOUSSE_LAT, SOUSSE_LON);
        Artisan withoutCoords = persistArtisanWithoutCoords("+21623000002", "NoGeo", "Tunis");

        // Position unavailable (no GPS, no city): all active artisans returned without invented distances
        ArtisanSearchPageResponse noLocation = artisanSearchService.search(
                null, null, null, null, 0, 20);
        assertTrue(noLocation.content().stream().anyMatch(a -> a.id().equals(withCoords.getId())));
        assertTrue(noLocation.content().stream().anyMatch(a -> a.id().equals(withoutCoords.getId())));
        assertTrue(noLocation.content().stream().allMatch(a -> a.distanceKm() == null));

        // Permission granted with narrow radius around Tunis: no result (NoGeo has no coordinates)
        ArtisanSearchPageResponse emptyNarrow = artisanSearchService.search(
                null, null, null, null, TUNIS_LAT, TUNIS_LON, 5.0, 0, 20);
        assertEquals(0, emptyNarrow.totalElements());
        assertTrue(emptyNarrow.content().isEmpty());

        // Widening the radius finds Sousse artisan
        ArtisanSearchPageResponse widened = artisanSearchService.search(
                null, null, null, null, TUNIS_LAT, TUNIS_LON, 150.0, 0, 20);
        assertEquals(1, widened.totalElements());
        assertEquals(withCoords.getId(), widened.content().get(0).id());
        assertNotNull(widened.content().get(0).distanceKm());
        assertTrue(widened.content().get(0).distanceKm() > 100.0);

        // Permission refused -> manual city search still finds artisan without GPS
        ArtisanSearchPageResponse manualNoGeo = artisanSearchService.search(
                null, null, null, "Tunis", 0, 20);
        assertEquals(1, manualNoGeo.totalElements());
        assertEquals(withoutCoords.getId(), manualNoGeo.content().get(0).id());
        assertNull(manualNoGeo.content().get(0).distanceKm());

        // Invalid radius / partial coordinates are rejected with 400
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> artisanSearchService.search(null, null, null, null, null, null, 15.0, 0, 20))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> artisanSearchService.search(null, null, null, null, TUNIS_LAT, null, 10.0, 0, 20))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> shopProfileService.searchPublicShops(null, null, TUNIS_LAT, TUNIS_LON, 0.2, 0, 20))
                .getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> productCatalogService.search(
                        null, null, null, null, null, null, null, null, null,
                        TUNIS_LAT, TUNIS_LON, 250.0, null, 0, 20))
                .getStatusCode());
    }

    private Artisan persistArtisanWithoutCoords(String phone, String firstName, String city) {
        Artisan artisan = new Artisan();
        artisan.setFirstName(firstName);
        artisan.setLastName("Manual");
        artisan.setPhone(phone);
        artisan.setPasswordHash("hashed");
        artisan.setEmailVerified(true);
        artisan.setStatus(UserStatus.ACTIVE);

        ArtisanServiceArea area = new ArtisanServiceArea();
        area.setArtisan(artisan);
        area.setCity(city);
        area.setArea("Centre");
        artisan.getServiceAreas().add(area);
        return artisanRepository.saveAndFlush(artisan);
    }

    private Artisan persistArtisan(String phone, String firstName, String city, double lat, double lon) {
        Artisan artisan = new Artisan();
        artisan.setFirstName(firstName);
        artisan.setLastName("Geo");
        artisan.setPhone(phone);
        artisan.setPasswordHash("hashed");
        artisan.setEmailVerified(true);
        artisan.setStatus(UserStatus.ACTIVE);
        artisan.setLatitude(lat);
        artisan.setLongitude(lon);

        ArtisanServiceArea area = new ArtisanServiceArea();
        area.setArtisan(artisan);
        area.setCity(city);
        area.setArea("Centre");
        artisan.getServiceAreas().add(area);
        return artisanRepository.saveAndFlush(artisan);
    }

    private Shop persistShop(
            String phone,
            String name,
            String city,
            String publicAddress,
            double lat,
            double lon) {
        Customer owner = new Customer();
        owner.setFirstName("Owner");
        owner.setLastName("Geo");
        owner.setPhone(phone);
        owner.setPasswordHash("hashed");
        owner.setEmailVerified(true);
        owner.setStatus(UserStatus.ACTIVE);
        owner = customerRepository.saveAndFlush(owner);

        Shop shop = new Shop();
        shop.setOwnerCustomer(owner);
        shop.setSellerType(SellerType.BOUTIQUE);
        shop.setTradeName(name);
        shop.setCity(city);
        shop.setPublicAddress(publicAddress);
        shop.setLatitude(lat);
        shop.setLongitude(lon);
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        shop.setVerified(true);
        return shopRepository.saveAndFlush(shop);
    }

    private void persistSuspendedShop(String phone, String name, String city, double lat, double lon) {
        Shop shop = persistShop(phone, name, city, "Hidden", lat, lon);
        shop.setVerificationStatus(ShopVerificationStatus.SUSPENDED);
        shop.setVerified(false);
        shopRepository.saveAndFlush(shop);
    }

    private Product persistProduct(Shop shop, ProductCategory category, String name) {
        Product product = new Product();
        product.setSellerCustomer(shop.getOwnerCustomer());
        product.setShop(shop);
        product.setCategory(category);
        product.setName(name);
        product.setPrice(new BigDecimal("100.00"));
        product.setCondition(ProductCondition.NEUF);
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        product.setModerationStatus(ProductModerationStatus.NORMAL);
        return productRepository.saveAndFlush(product);
    }
}
