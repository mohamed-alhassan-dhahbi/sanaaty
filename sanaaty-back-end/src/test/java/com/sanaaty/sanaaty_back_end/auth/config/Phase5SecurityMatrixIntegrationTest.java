package com.sanaaty.sanaaty_back_end.auth.config;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.sanaaty.sanaaty_back_end.auth.security.JwtService;
import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;
import com.sanaaty.sanaaty_back_end.favorites.entity.Favorite;
import com.sanaaty.sanaaty_back_end.favorites.repository.FavoriteRepository;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.reports.entity.Report;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportReason;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;
import com.sanaaty.sanaaty_back_end.reports.repository.ReportRepository;
import com.sanaaty.sanaaty_back_end.requests.entity.ServiceRequest;
import com.sanaaty.sanaaty_back_end.requests.enums.ServiceRequestStatus;
import com.sanaaty.sanaaty_back_end.requests.repository.ServiceRequestRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class Phase5SecurityMatrixIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ArtisanRepository artisanRepository;

    @Autowired
    private AdminRepository adminRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductCategoryRepository categoryRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private FavoriteRepository favoriteRepository;

    @Autowired
    private ServiceRequestRepository serviceRequestRepository;

    @Autowired
    private ReportRepository reportRepository;

    private Customer customer;
    private Customer sellerCustomer;
    private Artisan artisan;
    private Artisan otherArtisan;
    private Admin admin;
    private Shop shop;
    private ProductCategory category;
    private Product product;
    private Favorite customerFavorite;
    private ServiceRequest serviceRequest;
    private Report report;

    private String customerToken;
    private String sellerToken;
    private String artisanToken;
    private String otherArtisanToken;
    private String adminToken;

    @BeforeEach
    void setUp() {
        customer = persistCustomer("+21620000001", "customer1@example.test");
        sellerCustomer = persistCustomer("+21620000002", "seller1@example.test");
        artisan = persistArtisan("+21620000003", "artisan1@example.test");
        otherArtisan = persistArtisan("+21620000004", "artisan2@example.test");
        admin = persistAdmin("+21620000005", "admin1@example.test");

        shop = new Shop();
        shop.setOwnerCustomer(sellerCustomer);
        shop.setSellerType(SellerType.BOUTIQUE);
        shop.setTradeName("Atelier Tunis");
        shop.setDescription("Outillage et materiaux");
        shop.setAddress("12 Rue de la Liberte");
        shop.setCity("Tunis");
        shop.setPhone("+21655000002");
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);
        shop.setVerified(true);
        shop = shopRepository.saveAndFlush(shop);

        category = new ProductCategory();
        category.setName("Outillage");
        category.setActive(true);
        category = categoryRepository.saveAndFlush(category);

        product = new Product();
        product.setSellerCustomer(sellerCustomer);
        product.setShop(shop);
        product.setCategory(category);
        product.setName("Perceuse Pro");
        product.setBrand("Bosch");
        product.setDescription("Perceuse sans fil");
        product.setPrice(new BigDecimal("320.00"));
        product.setCondition(ProductCondition.NEUF);
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        product.setModerationStatus(ProductModerationStatus.NORMAL);
        product = productRepository.saveAndFlush(product);

        customerFavorite = new Favorite();
        customerFavorite.setCustomer(customer);
        customerFavorite.setProduct(product);
        customerFavorite = favoriteRepository.saveAndFlush(customerFavorite);

        serviceRequest = new ServiceRequest();
        serviceRequest.setCustomer(customer);
        serviceRequest.setArtisan(artisan);
        serviceRequest.setTitle("Reparation");
        serviceRequest.setDescription("Besoin de reparation");
        serviceRequest.setLocationCity("Tunis");
        serviceRequest.setLocationArea("Marsa");
        serviceRequest.setStatus(ServiceRequestStatus.NEW);
        serviceRequest = serviceRequestRepository.saveAndFlush(serviceRequest);

        report = new Report();
        report.setReporterCustomer(customer);
        report.setTargetType(ReportTargetType.PRODUCT);
        report.setTargetId(product.getId());
        report.setReason(ReportReason.WRONG_INFORMATION);
        report.setStatus(ReportStatus.OPEN);
        report = reportRepository.saveAndFlush(report);

        customerToken = token(customer.getPhone(), "ROLE_CUSTOMER");
        sellerToken = token(sellerCustomer.getPhone(), "ROLE_CUSTOMER", "ROLE_SELLER");
        artisanToken = token(artisan.getPhone(), "ROLE_ARTISAN");
        otherArtisanToken = token(otherArtisan.getPhone(), "ROLE_ARTISAN");
        adminToken = token(admin.getPhone(), "ROLE_ADMIN");
    }

    @Test
    void publicEndpointsNeverExposePrivateContacts() throws Exception {
        mockMvc.perform(get("/api/artisans/{id}", artisan.getId()))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString(artisan.getPhone()))))
                .andExpect(content().string(not(containsString(artisan.getEmail()))))
                .andExpect(content().string(not(containsString("wa.me"))));

        mockMvc.perform(get("/api/shops/{id}", shop.getId()))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString(shop.getPhone()))))
                .andExpect(content().string(not(containsString(shop.getAddress()))))
                .andExpect(content().string(not(containsString(sellerCustomer.getPhone()))))
                .andExpect(content().string(not(containsString("wa.me"))));

        mockMvc.perform(get("/api/products/{id}", product.getId()))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString(shop.getPhone()))))
                .andExpect(content().string(not(containsString(shop.getAddress()))))
                .andExpect(content().string(not(containsString("wa.me"))));
    }

    @Test
    void contactAccessMatrixEnforcesAuthAndRoles() throws Exception {
        mockMvc.perform(get("/api/artisans/{id}/contact", artisan.getId()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/shops/{id}/contact", shop.getId()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/products/{id}/contact", product.getId()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/artisans/{id}/contact", artisan.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/artisans/{id}/contact", artisan.getId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.phone").value(artisan.getPhone()))
                .andExpect(jsonPath("$.whatsappUrl").value("https://wa.me/21620000003"));

        mockMvc.perform(get("/api/shops/{id}/contact", shop.getId())
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(shop.getPhone()));

        mockMvc.perform(get("/api/products/{id}/contact", product.getId())
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(shop.getPhone()));
    }

    @Test
    void reportAndAdminModerationMatrixEnforcesRolesAndVisibility() throws Exception {
        mockMvc.perform(post("/api/reports")
                        .contentType("application/json")
                        .content("{\"targetType\":\"ARTISAN\",\"targetId\":\"%s\",\"reason\":\"SPAM\"}".formatted(artisan.getId())))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/reports")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType("application/json")
                        .content("{\"targetType\":\"ARTISAN\",\"targetId\":\"%s\",\"reason\":\"SPAM\"}".formatted(artisan.getId())))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/reports")
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/admin/products/{id}/hide", product.getId())
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openReports").value(1));

        mockMvc.perform(patch("/api/admin/products/{id}/hide", product.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType("application/json")
                        .content("{\"note\":\"Verification\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publicationStatus").value("HIDDEN"));

        mockMvc.perform(get("/api/products/{id}", product.getId()))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/products/{id}/contact", product.getId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/admin/products/{id}/restore", product.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publicationStatus").value("ACTIVE"));

        mockMvc.perform(get("/api/products/{id}", product.getId()))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
    }

    @Test
    void idorAttemptsOnProductsFavoritesRequestsAndReportsAreBlocked() throws Exception {
        // Artisan cannot pause or update another seller's product
        mockMvc.perform(patch("/api/products/{id}/pause", product.getId())
                        .header("Authorization", "Bearer " + artisanToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/products/{id}", product.getId())
                        .header("Authorization", "Bearer " + artisanToken)
                        .contentType("application/json")
                        .content("""
                                {
                                  "name":"Pirate",
                                  "brand":"Fake",
                                  "description":"Tentative IDOR",
                                  "categoryId":"%s",
                                  "price":10.00,
                                  "condition":"NEUF",
                                  "availability":"IN_STOCK"
                                }
                                """.formatted(category.getId())))
                .andExpect(status().isNotFound());

        // SellerCustomer cannot delete Customer's favorite
        mockMvc.perform(delete("/api/favorites/{id}", customerFavorite.getId())
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isNotFound());

        // SellerCustomer cannot cancel Customer's service request
        mockMvc.perform(patch("/api/service-requests/{id}/cancel", serviceRequest.getId())
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isNotFound());

        // OtherArtisan cannot read Artisan's service request
        mockMvc.perform(get("/api/artisans/me/service-requests/{id}", serviceRequest.getId())
                        .header("Authorization", "Bearer " + otherArtisanToken))
                .andExpect(status().isNotFound());

        // SellerCustomer does not see Customer's reports
        mockMvc.perform(get("/api/reports/me")
                        .header("Authorization", "Bearer " + sellerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // SellerCustomer cannot read Customer's private report target via customer endpoint
        mockMvc.perform(get("/api/reports/me")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(report.getId().toString()));
    }

    private Customer persistCustomer(String phone, String email) {
        Customer entity = new Customer();
        entity.setFirstName("Client");
        entity.setLastName("Test");
        entity.setPhone(phone);
        entity.setEmail(email);
        entity.setEmailVerified(true);
        entity.setPasswordHash("hashed");
        entity.setStatus(UserStatus.ACTIVE);
        return customerRepository.saveAndFlush(entity);
    }

    private Artisan persistArtisan(String phone, String email) {
        Artisan entity = new Artisan();
        entity.setFirstName("Artisan");
        entity.setLastName("Test");
        entity.setPhone(phone);
        entity.setEmail(email);
        entity.setEmailVerified(true);
        entity.setPasswordHash("hashed");
        entity.setStatus(UserStatus.ACTIVE);
        return artisanRepository.saveAndFlush(entity);
    }

    private Admin persistAdmin(String phone, String email) {
        Admin entity = new Admin();
        entity.setFirstName("Admin");
        entity.setLastName("Test");
        entity.setPhone(phone);
        entity.setEmail(email);
        entity.setEmailVerified(true);
        entity.setPasswordHash("hashed");
        entity.setStatus(UserStatus.ACTIVE);
        return adminRepository.saveAndFlush(entity);
    }

    private String token(String phone, String... roles) {
        return jwtService.generateAccessToken(new User(
                phone,
                "unused",
                List.of(roles).stream().map(SimpleGrantedAuthority::new).toList()));
    }
}
