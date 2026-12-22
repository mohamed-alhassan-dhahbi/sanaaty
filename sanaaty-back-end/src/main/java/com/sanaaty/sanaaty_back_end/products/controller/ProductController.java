package com.sanaaty.sanaaty_back_end.products.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.sanaaty.sanaaty_back_end.products.dto.request.CreateProductRequest;
import com.sanaaty.sanaaty_back_end.products.dto.request.UpdateProductRequest;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductCatalogPageResponse;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductDetailResponse;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductResponse;
import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCatalogSort;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;
import com.sanaaty.sanaaty_back_end.products.service.ProductCatalogService;
import com.sanaaty.sanaaty_back_end.products.service.ProductService;
import com.sanaaty.sanaaty_back_end.shops.enums.SellerType;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;
    private final ProductCatalogService productCatalogService;

    public ProductController(
            ProductService productService,
            ProductCatalogService productCatalogService) {
        this.productService = productService;
        this.productCatalogService = productCatalogService;
    }

    @GetMapping
    public ProductCatalogPageResponse search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) BigDecimal minimumPrice,
            @RequestParam(required = false) BigDecimal maximumPrice,
            @RequestParam(required = false) ProductCondition condition,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) ProductAvailabilityStatus availability,
            @RequestParam(required = false) SellerType sellerType,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm,
            @RequestParam(required = false) ProductCatalogSort sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        if (latitude == null && longitude == null && radiusKm == null) {
            return productCatalogService.search(
                    keyword, categoryId, minimumPrice, maximumPrice, condition,
                    brand, availability, sellerType, city, sort, page, size);
        }
        return productCatalogService.search(
                keyword, categoryId, minimumPrice, maximumPrice, condition,
                brand, availability, sellerType, city,
                latitude, longitude, radiusKm, sort, page, size);
    }

    @GetMapping("/{productId}")
    public ProductDetailResponse getPublicProduct(
            @PathVariable UUID productId,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude) {
        if (latitude == null && longitude == null) {
            return productCatalogService.getProductDetails(productId);
        }
        return productCatalogService.getProductDetails(productId, latitude, longitude);
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public List<ProductResponse> getMyProducts(Authentication authentication) {
        return productService.getMyProducts(authentication);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<ProductResponse> create(
            Authentication authentication,
            @Valid @RequestPart("product") CreateProductRequest request,
            @RequestPart(value = "photos", required = false) List<MultipartFile> photos) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productService.create(authentication, request, photos));
    }

    @PutMapping("/{productId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ProductResponse update(
            Authentication authentication,
            @PathVariable UUID productId,
            @Valid @RequestBody UpdateProductRequest request) {
        return productService.update(authentication, productId, request);
    }

    @PatchMapping("/{productId}/pause")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ProductResponse pause(
            Authentication authentication,
            @PathVariable UUID productId) {
        return productService.pause(authentication, productId);
    }

    @PatchMapping("/{productId}/reactivate")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ProductResponse reactivate(
            Authentication authentication,
            @PathVariable UUID productId) {
        return productService.reactivate(authentication, productId);
    }

    @PatchMapping("/{productId}/mark-sold")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ProductResponse markSold(
            Authentication authentication,
            @PathVariable UUID productId) {
        return productService.markSold(authentication, productId);
    }

    @PostMapping(path = "/{productId}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ProductResponse addPhotos(
            Authentication authentication,
            @PathVariable UUID productId,
            @RequestPart("photos") List<MultipartFile> photos) {
        return productService.addPhotos(authentication, productId, photos);
    }

    @DeleteMapping("/{productId}/photos/{photoId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")
    public ResponseEntity<Void> deletePhoto(
            Authentication authentication,
            @PathVariable UUID productId,
            @PathVariable UUID photoId) {
        productService.deletePhoto(authentication, productId, photoId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{productId}/photos/{photoId}")
    public ResponseEntity<Resource> getPhoto(
            @PathVariable UUID productId,
            @PathVariable UUID photoId) {
        Resource resource = productService.getPhoto(productId, photoId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(resource);
    }
}
