package com.sanaaty.sanaaty_back_end.products.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;
import com.sanaaty.sanaaty_back_end.products.dto.request.CreateProductRequest;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.repository.ProductImageRepository;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

class ProductServiceTest {

    @Test
    void customerSellerCreatesActiveProduct() {
        var productRepository = mock(ProductRepository.class);
        var imageRepository = mock(ProductImageRepository.class);
        var categoryRepository = mock(ProductCategoryRepository.class);
        var shopRepository = mock(ShopRepository.class);
        var customerRepository = mock(CustomerRepository.class);
        var artisanRepository = mock(ArtisanRepository.class);

        UUID categoryId = UUID.randomUUID();
        ProductCategory category = new ProductCategory();
        category.setId(categoryId);
        category.setName("Electronics");
        category.setActive(true);

        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setPhone("22111222");
        customer.setStatus(UserStatus.ACTIVE);

        Shop shop = new Shop();
        shop.setId(UUID.randomUUID());
        shop.setOwnerCustomer(customer);
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);

        Authentication authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn("22111222");
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        when(customerRepository.findByPhone("22111222")).thenReturn(Optional.of(customer));
        when(shopRepository.findByOwnerCustomer_Id(customer.getId())).thenReturn(Optional.of(shop));
        when(categoryRepository.findByIdAndActiveTrue(categoryId)).thenReturn(Optional.of(category));
        when(productRepository.saveAndFlush(any(Product.class)))
                .thenAnswer(invocation -> {
                    Product product = invocation.getArgument(0);
                    product.setId(UUID.randomUUID());
                    return product;
                });

        ProductService service = new ProductService(
                productRepository, imageRepository, categoryRepository, shopRepository,
                customerRepository, artisanRepository, "build/test-products");

        var response = service.create(
                authentication,
                new CreateProductRequest(
                        "  Smartphone  ",
                        "  Description  ",
                        categoryId,
                        new BigDecimal("1250"),
                        ProductCondition.NEUF,
                        ProductAvailabilityStatus.IN_STOCK,
                        " Samsung "),
                List.of());

        assertEquals("Smartphone", response.name());
        assertEquals("Samsung", response.brand());
        assertEquals(new BigDecimal("1250.00"), response.price());
        assertEquals(ProductPublicationStatus.ACTIVE, response.publicationStatus());
        assertEquals(ProductModerationStatus.NORMAL, response.moderationStatus());
        assertEquals(ProductAvailabilityStatus.IN_STOCK, response.availabilityStatus());
    }

    @Test
    void sellerWithoutShopIsRejected() {
        var productRepository = mock(ProductRepository.class);
        var imageRepository = mock(ProductImageRepository.class);
        var categoryRepository = mock(ProductCategoryRepository.class);
        var shopRepository = mock(ShopRepository.class);
        var customerRepository = mock(CustomerRepository.class);
        var artisanRepository = mock(ArtisanRepository.class);

        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setPhone("22111222");
        customer.setStatus(UserStatus.ACTIVE);

        Authentication authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn("22111222");
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        when(customerRepository.findByPhone("22111222")).thenReturn(Optional.of(customer));
        when(shopRepository.findByOwnerCustomer_Id(customer.getId())).thenReturn(Optional.empty());

        ProductService service = new ProductService(
                productRepository, imageRepository, categoryRepository, shopRepository,
                customerRepository, artisanRepository, "build/test-products");

        assertThrows(org.springframework.security.access.AccessDeniedException.class,
                () -> service.create(
                        authentication,
                        new CreateProductRequest(
                                "Phone",
                                null,
                                UUID.randomUUID(),
                                BigDecimal.ONE,
                                ProductCondition.OCCASION,
                                ProductAvailabilityStatus.OUT_OF_STOCK),
                        List.of()));

        verify(categoryRepository, never()).findByIdAndActiveTrue(any());
        verify(productRepository, never()).saveAndFlush(any(Product.class));
    }

    @Test
    void rejectsTooManyPhotos() {
        UUID categoryId = UUID.randomUUID();
        Authentication authentication = sellerAuthentication("22111222");
        var context = sellerContext(categoryId);

        List<MockMultipartFile> photos = java.util.stream.IntStream.range(0, 11)
                .mapToObj(index -> new MockMultipartFile(
                        "photos",
                        "photo-" + index + ".jpg",
                        "image/jpeg",
                        new byte[] { (byte) 0xff, (byte) 0xd8, (byte) 0xff }))
                .toList();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> context.service().create(
                        authentication,
                        new CreateProductRequest(
                                "Phone",
                                null,
                                categoryId,
                                BigDecimal.ONE,
                                ProductCondition.NEUF,
                                ProductAvailabilityStatus.IN_STOCK),
                        List.copyOf(photos)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    private Authentication sellerAuthentication(String phone) {
        Authentication authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn(phone);
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        return authentication;
    }

    private SellerContext sellerContext(UUID categoryId) {
        var productRepository = mock(ProductRepository.class);
        var imageRepository = mock(ProductImageRepository.class);
        var categoryRepository = mock(ProductCategoryRepository.class);
        var shopRepository = mock(ShopRepository.class);
        var customerRepository = mock(CustomerRepository.class);
        var artisanRepository = mock(ArtisanRepository.class);

        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setPhone("22111222");
        customer.setStatus(UserStatus.ACTIVE);

        Shop shop = new Shop();
        shop.setId(UUID.randomUUID());
        shop.setOwnerCustomer(customer);
        shop.setVerificationStatus(ShopVerificationStatus.VERIFIED);

        ProductCategory category = new ProductCategory();
        category.setId(categoryId);
        category.setActive(true);

        Authentication authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn("22111222");
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        when(customerRepository.findByPhone("22111222")).thenReturn(Optional.of(customer));
        when(shopRepository.findByOwnerCustomer_Id(customer.getId())).thenReturn(Optional.of(shop));
        when(categoryRepository.findByIdAndActiveTrue(categoryId)).thenReturn(Optional.of(category));
        when(productRepository.saveAndFlush(any(Product.class)))
                .thenAnswer(invocation -> {
                    Product product = invocation.getArgument(0);
                    product.setId(UUID.randomUUID());
                    return product;
                });

        return new SellerContext(new ProductService(
                productRepository, imageRepository, categoryRepository, shopRepository,
                customerRepository, artisanRepository, "build/test-products"));
    }

    private record SellerContext(ProductService service) {
    }
}
