package com.sanaaty.sanaaty_back_end.products.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;
import com.sanaaty.sanaaty_back_end.products.dto.request.UpdateProductRequest;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.entity.ProductImage;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductImageRepository;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@ExtendWith(MockitoExtension.class)
class ProductManagementServiceTest {

    @Mock
    private ProductRepository productRepository;
    @Mock
    private ProductImageRepository productImageRepository;
    @Mock
    private ProductCategoryRepository categoryRepository;
    @Mock
    private ShopRepository shopRepository;
    @Mock
    private CustomerRepository customerRepository;
    @Mock
    private ArtisanRepository artisanRepository;

    @TempDir
    private Path uploadDirectory;

    private ProductService service;
    private Customer customer;
    private Authentication authentication;

    @BeforeEach
    void setUp() {
        service = new ProductService(
                productRepository,
                productImageRepository,
                categoryRepository,
                shopRepository,
                customerRepository,
                artisanRepository,
                uploadDirectory.toString());

        customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setPhone("22111222");
        customer.setStatus(UserStatus.ACTIVE);

        authentication = mock(Authentication.class);
        when(authentication.getName()).thenReturn(customer.getPhone());
        when(authentication.getAuthorities()).thenAnswer(
                invocation -> List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        when(customerRepository.findByPhone(customer.getPhone())).thenReturn(Optional.of(customer));
    }

    @Test
    void updateChangesEditableFieldsButPreservesPublicationAndModeration() {
        Product product = product();
        UUID updatedCategoryId = UUID.randomUUID();
        ProductCategory category = new ProductCategory();
        category.setId(updatedCategoryId);
        category.setActive(true);
        when(categoryRepository.findByIdAndActiveTrue(updatedCategoryId)).thenReturn(Optional.of(category));
        when(productRepository.findOwnedByCustomerForUpdate(product.getId(), customer.getId()))
                .thenReturn(Optional.of(product));
        when(productRepository.saveAndFlush(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.update(
                authentication,
                product.getId(),
                new UpdateProductRequest(
                        " Updated name ",
                        " Updated description ",
                        updatedCategoryId,
                        new BigDecimal("19.5"),
                        ProductCondition.OCCASION,
                        ProductAvailabilityStatus.LOW_STOCK,
                        " New brand "));

        assertEquals("Updated name", response.name());
        assertEquals("New brand", response.brand());
        assertEquals("Updated description", response.description());
        assertEquals(new BigDecimal("19.50"), response.price());
        assertEquals(ProductPublicationStatus.ACTIVE, response.publicationStatus());
        assertEquals(ProductModerationStatus.REPORTED, response.moderationStatus());
        assertEquals(ProductAvailabilityStatus.LOW_STOCK, response.availabilityStatus());
    }

    @Test
    void anotherSellerCannotChangeProductThroughManagement() {
        Product product = product();
        when(productRepository.findOwnedByCustomerForUpdate(product.getId(), customer.getId()))
                .thenReturn(Optional.empty());

        ResponseStatusException pauseException = assertThrows(
                ResponseStatusException.class,
                () -> service.pause(authentication, product.getId()));
        ResponseStatusException updateException = assertThrows(
                ResponseStatusException.class,
                () -> service.update(
                        authentication,
                        product.getId(),
                        new UpdateProductRequest(
                                "Stolen update",
                                null,
                                UUID.randomUUID(),
                                BigDecimal.ONE,
                                ProductCondition.NEUF,
                                ProductAvailabilityStatus.IN_STOCK,
                                null)));

        assertEquals(404, pauseException.getStatusCode().value());
        assertEquals(404, updateException.getStatusCode().value());
        verify(categoryRepository, never()).findByIdAndActiveTrue(any());
        verify(productRepository, never()).saveAndFlush(any(Product.class));
    }

    @Test
    void sellerCanPauseReactivateAndMarkSoldWithoutChangingAvailability() {
        Product product = product();
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        when(productRepository.findOwnedByCustomerForUpdate(product.getId(), customer.getId()))
                .thenReturn(Optional.of(product));
        when(productRepository.saveAndFlush(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(
                ProductPublicationStatus.PAUSED,
                service.pause(authentication, product.getId()).publicationStatus());
        assertEquals(
                ProductPublicationStatus.ACTIVE,
                service.reactivate(authentication, product.getId()).publicationStatus());
        var sold = service.markSold(authentication, product.getId());

        assertEquals(ProductPublicationStatus.SOLD, sold.publicationStatus());
        assertEquals(ProductAvailabilityStatus.IN_STOCK, sold.availabilityStatus());
    }

    @Test
    void cannotReactivateProductUnderReview() {
        Product product = product();
        product.setPublicationStatus(ProductPublicationStatus.PAUSED);
        product.setModerationStatus(ProductModerationStatus.UNDER_REVIEW);
        when(productRepository.findOwnedByCustomerForUpdate(product.getId(), customer.getId()))
                .thenReturn(Optional.of(product));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.reactivate(authentication, product.getId()));

        assertEquals(409, exception.getStatusCode().value());
        verify(productRepository, never()).saveAndFlush(any(Product.class));
    }

    @Test
    void sellerCanAppendPhotoButCannotExceedProductPhotoLimit() throws Exception {
        Product product = product();
        MockMultipartFile photo = validPng();
        ProductImage existingPhoto = new ProductImage();
        existingPhoto.setId(UUID.randomUUID());
        existingPhoto.setProduct(product);
        existingPhoto.setContentType("image/png");
        existingPhoto.setSizeBytes(8);
        existingPhoto.setSortOrder(0);
        when(productRepository.findOwnedByCustomerForUpdate(product.getId(), customer.getId()))
                .thenReturn(Optional.of(product));
        when(productImageRepository.findAllByProduct_IdOrderBySortOrderAsc(product.getId()))
                .thenReturn(List.of(existingPhoto));
        when(productImageRepository.saveAndFlush(any(ProductImage.class))).thenAnswer(invocation -> {
            ProductImage image = invocation.getArgument(0);
            image.setId(UUID.randomUUID());
            return image;
        });

        var response = service.addPhotos(authentication, product.getId(), List.of(photo));

        assertEquals(2, response.images().size());
        assertEquals(1, response.images().get(1).sortOrder());
        try (var files = Files.list(uploadDirectory.resolve(product.getId().toString()))) {
            assertEquals(1, files.count());
        }

        when(productRepository.findOwnedByCustomerForUpdate(product.getId(), customer.getId()))
                .thenReturn(Optional.of(product));
        when(productImageRepository.findAllByProduct_IdOrderBySortOrderAsc(product.getId()))
                .thenReturn(java.util.stream.IntStream.range(0, ProductService.MAX_PHOTOS)
                        .mapToObj(index -> {
                            ProductImage image = new ProductImage();
                            image.setSortOrder(index);
                            return image;
                        })
                        .toList());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.addPhotos(authentication, product.getId(), List.of(photo)));
        assertEquals(400, exception.getStatusCode().value());
    }

    @Test
    void deletingPhotoRemovesItsFileAndMetadata() throws Exception {
        Product product = product();
        Path productDirectory = uploadDirectory.resolve(product.getId().toString());
        Files.createDirectories(productDirectory);
        Path photoFile = productDirectory.resolve("photo.png");
        Files.write(photoFile, new byte[] { 1, 2, 3 });
        ProductImage image = new ProductImage();
        image.setId(UUID.randomUUID());
        image.setProduct(product);
        image.setStoragePath(photoFile.toString());
        when(productRepository.findOwnedByCustomerForUpdate(product.getId(), customer.getId()))
                .thenReturn(Optional.of(product));
        when(productImageRepository.findByIdAndProduct_Id(image.getId(), product.getId()))
                .thenReturn(Optional.of(image));

        service.deletePhoto(authentication, product.getId(), image.getId());

        assertFalse(Files.exists(photoFile));
        verify(productImageRepository).delete(image);
        verify(productImageRepository).flush();
    }

    private Product product() {
        Product product = new Product();
        product.setId(UUID.randomUUID());
        product.setSellerCustomer(customer);
        ProductCategory category = new ProductCategory();
        category.setId(UUID.randomUUID());
        category.setActive(true);
        product.setCategory(category);
        product.setName("Product");
        product.setPrice(new BigDecimal("10.00"));
        product.setCondition(ProductCondition.NEUF);
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setAvailabilityStatus(ProductAvailabilityStatus.IN_STOCK);
        product.setModerationStatus(ProductModerationStatus.REPORTED);
        return product;
    }

    private MockMultipartFile validPng() {
        return new MockMultipartFile(
                "photos",
                "photo.png",
                "image/png",
                new byte[] { (byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a });
    }
}
