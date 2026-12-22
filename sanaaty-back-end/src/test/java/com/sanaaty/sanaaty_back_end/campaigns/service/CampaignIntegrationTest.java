package com.sanaaty.sanaaty_back_end.campaigns.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.campaigns.dto.request.CreateCampaignRequest;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.CampaignResponse;
import com.sanaaty.sanaaty_back_end.campaigns.dto.response.PublicSponsoredItemResponse;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignEventType;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignStatus;
import com.sanaaty.sanaaty_back_end.campaigns.enums.CampaignTargetType;
import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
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
class CampaignIntegrationTest {

    @Autowired
    private CampaignService campaignService;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductCategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Test
    void fullLifecycleEventsLabelAndAutoExpiration() {
        Customer owner = persistCustomer("+21624000001");
        Customer otherOwner = persistCustomer("+21624000002");
        Shop shop = persistShop(owner, "Atelier Pub");
        persistShop(otherOwner, "Autre Boutique");
        Product product = persistProduct(shop, "Scie circulaire");

        Authentication ownerAuth = auth(owner.getPhone(), "ROLE_CUSTOMER");
        Authentication otherAuth = auth(otherOwner.getPhone(), "ROLE_CUSTOMER");
        Instant now = Instant.now();

        CampaignResponse created = campaignService.createCampaign(
                ownerAuth,
                new CreateCampaignRequest(
                        CampaignTargetType.PRODUCT,
                        product.getId(),
                        "Promo Scie",
                        BigDecimal.ZERO,
                        now.minus(1, ChronoUnit.HOURS),
                        now.plus(2, ChronoUnit.DAYS)));

        assertEquals(CampaignStatus.DRAFT, created.status());
        assertEquals("Sponsorisé", created.sponsoredLabel());

        // Another seller cannot submit someone else's campaign or advertise their product
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> campaignService.submitForApproval(otherAuth, created.id()))
                .getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> campaignService.createCampaign(
                        otherAuth,
                        new CreateCampaignRequest(
                                CampaignTargetType.PRODUCT,
                                product.getId(),
                                "Vol Pub",
                                BigDecimal.TEN,
                                now,
                                now.plus(1, ChronoUnit.DAYS))))
                .getStatusCode());

        CampaignResponse pending = campaignService.submitForApproval(ownerAuth, created.id());
        assertEquals(CampaignStatus.PENDING_APPROVAL, pending.status());
        assertTrue(campaignService.getActiveSponsoredItems(now).isEmpty());

        CampaignResponse active = campaignService.approveCampaign(created.id(), now);
        assertEquals(CampaignStatus.ACTIVE, active.status());
        assertTrue(productRepository.findById(product.getId()).orElseThrow().isSponsored());

        List<PublicSponsoredItemResponse> sponsored = campaignService.getActiveSponsoredItems(now);
        assertEquals(1, sponsored.size());
        assertTrue(sponsored.get(0).sponsored());
        assertEquals("Sponsorisé", sponsored.get(0).sponsoredLabel());

        // Record impressions and clicks
        campaignService.recordEvent(created.id(), CampaignEventType.IMPRESSION, now);
        campaignService.recordEvent(created.id(), CampaignEventType.IMPRESSION, now);
        campaignService.recordEvent(created.id(), CampaignEventType.CLICK, now);

        CampaignResponse withCounts = campaignService.getMyCampaigns(ownerAuth).get(0);
        assertEquals(2L, withCounts.impressionCount());
        assertEquals(1L, withCounts.clickCount());

        // Auto-expiration after endsAt hides the campaign and clears sponsored flag
        Instant afterEnd = now.plus(3, ChronoUnit.DAYS);
        assertTrue(campaignService.getActiveSponsoredItems(afterEnd).isEmpty());
        int expiredCount = campaignService.expireEndedCampaigns(afterEnd);
        assertEquals(1, expiredCount);
        assertFalse(productRepository.findById(product.getId()).orElseThrow().isSponsored());
        assertEquals(CampaignStatus.ENDED, campaignService.getMyCampaigns(ownerAuth).get(0).status());

        // Recording event on ended campaign fails with 404
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(
                ResponseStatusException.class,
                () -> campaignService.recordEvent(created.id(), CampaignEventType.CLICK, afterEnd))
                .getStatusCode());
    }

    @Test
    void excludesSuspendedOwnerOrShopAndSupportsAdminSuspend() {
        Customer owner = persistCustomer("+21624000003");
        Shop shop = persistShop(owner, "Boutique Active");
        Authentication ownerAuth = auth(owner.getPhone(), "ROLE_CUSTOMER");
        Instant now = Instant.now();

        CampaignResponse created = campaignService.createCampaign(
                ownerAuth,
                new CreateCampaignRequest(
                        CampaignTargetType.SHOP,
                        null,
                        "Promo Boutique",
                        new BigDecimal("50.00"),
                        now.minus(1, ChronoUnit.HOURS),
                        now.plus(5, ChronoUnit.DAYS)));
        campaignService.submitForApproval(ownerAuth, created.id());
        campaignService.approveCampaign(created.id(), now);

        assertEquals(1, campaignService.getActiveSponsoredItems(now).size());

        // Suspended owner hides campaign from public results
        owner.setStatus(UserStatus.SUSPENDED);
        customerRepository.saveAndFlush(owner);
        assertTrue(campaignService.getActiveSponsoredItems(now).isEmpty());

        owner.setStatus(UserStatus.ACTIVE);
        customerRepository.saveAndFlush(owner);
        assertEquals(1, campaignService.getActiveSponsoredItems(now).size());

        // Admin suspend hides campaign
        CampaignResponse suspended = campaignService.suspendCampaign(created.id(), now);
        assertEquals(CampaignStatus.SUSPENDED, suspended.status());
        assertTrue(campaignService.getActiveSponsoredItems(now).isEmpty());
    }

    private Authentication auth(String phone, String role) {
        return new UsernamePasswordAuthenticationToken(
                phone, "n/a", List.of(new SimpleGrantedAuthority(role)));
    }

    private Customer persistCustomer(String phone) {
        Customer customer = new Customer();
        customer.setFirstName("Vendeur");
        customer.setLastName("Pub");
        customer.setPhone(phone);
        customer.setPasswordHash("hashed");
        customer.setEmailVerified(true);
        customer.setStatus(UserStatus.ACTIVE);
        return customerRepository.saveAndFlush(customer);
    }

    private Shop persistShop(Customer owner, String name) {
        Shop shop = new Shop();
        shop.setOwnerCustomer(owner);
        shop.setSellerType(SellerType.BOUTIQUE);
        shop.setTradeName(name);
        shop.setCity("Tunis");
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        shop.setVerified(true);
        return shopRepository.saveAndFlush(shop);
    }

    private Product persistProduct(Shop shop, String name) {
        ProductCategory category = new ProductCategory();
        category.setName("Cat Pub " + UUID.randomUUID());
        category.setActive(true);
        category = categoryRepository.saveAndFlush(category);

        Product product = new Product();
        product.setSellerCustomer(shop.getOwnerCustomer());
        product.setShop(shop);
        product.setCategory(category);
        product.setName(name);
        product.setPrice(new BigDecimal("199.00"));
        product.setCondition(ProductCondition.NEUF);
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        product.setModerationStatus(ProductModerationStatus.NORMAL);
        return productRepository.saveAndFlush(product);
    }
}
