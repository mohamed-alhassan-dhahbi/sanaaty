package com.sanaaty.sanaaty_back_end.products.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;
import com.sanaaty.sanaaty_back_end.products.dto.request.CreateProductRequest;
import com.sanaaty.sanaaty_back_end.products.dto.request.UpdateProductRequest;
import com.sanaaty.sanaaty_back_end.products.dto.response.ProductResponse;
import com.sanaaty.sanaaty_back_end.products.entity.Product;
import com.sanaaty.sanaaty_back_end.products.entity.ProductImage;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;
import com.sanaaty.sanaaty_back_end.products.repository.ProductImageRepository;
import com.sanaaty.sanaaty_back_end.products.repository.ProductRepository;
import com.sanaaty.sanaaty_back_end.shops.entity.Shop;
import com.sanaaty.sanaaty_back_end.shops.enums.ShopVerificationStatus;
import com.sanaaty.sanaaty_back_end.shops.repository.ShopRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;

@Service
public class ProductService {

    public static final int MAX_PHOTOS = 10;
    public static final long MAX_PHOTO_SIZE_BYTES = 5L * 1024 * 1024;

    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final ProductCategoryRepository categoryRepository;
    private final ShopRepository shopRepository;
    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final Path uploadDirectory;

    public ProductService(
            ProductRepository productRepository,
            ProductImageRepository productImageRepository,
            ProductCategoryRepository categoryRepository,
            ShopRepository shopRepository,
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            @Value("${app.products.upload-dir:uploads/products}") String uploadDirectory) {
        this.productRepository = productRepository;
        this.productImageRepository = productImageRepository;
        this.categoryRepository = categoryRepository;
        this.shopRepository = shopRepository;
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
    }

    @Transactional
    public ProductResponse create(
            Authentication authentication,
            CreateProductRequest request,
            List<MultipartFile> photos) {
        SellerOwner owner = findSellerOwner(authentication);
        ProductCategory category = categoryRepository.findByIdAndActiveTrue(request.categoryId())
                .orElseThrow(() -> notFound("Product category not found or inactive."));
        if (!hasActiveCategoryPath(category)) {
            throw badRequest("The product category or one of its parents is inactive.");
        }

        validatePhotos(photos);

        Product product = new Product();
        product.setSellerCustomer(owner.customer());
        product.setSellerArtisan(owner.artisan());
        product.setShop(owner.shop());
        product.setCategory(category);
        product.setName(normalizeRequired(request.name()));
        product.setBrand(normalizeOptional(request.brand()));
        product.setDescription(normalizeOptional(request.description()));
        product.setPrice(request.price().setScale(2));
        product.setCondition(request.condition());
        product.setAvailabilityStatus(request.availability());
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        product.setModerationStatus(ProductModerationStatus.NORMAL);
        product.setSponsored(false);

        Product saved = productRepository.saveAndFlush(product);
        List<Path> storedFiles = new ArrayList<>();
        try {
            storePhotos(saved, photos, 0, storedFiles);
            productRepository.flush();
        } catch (IOException | RuntimeException exception) {
            cleanupStoredFiles(storedFiles, exception);
            if (exception instanceof ResponseStatusException responseException) {
                throw responseException;
            }
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "The product photos could not be stored.",
                    exception);
        }
        return ProductResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getMyProducts(Authentication authentication) {
        SellerIdentity seller = findSellerIdentity(authentication);
        List<Product> products = seller.artisan() != null
                ? productRepository.findAllBySellerArtisan_IdOrderByCreatedAtDesc(seller.artisan().getId())
                : productRepository.findAllBySellerCustomer_IdOrderByCreatedAtDesc(seller.customer().getId());
        return products.stream().map(ProductResponse::from).toList();
    }

    @Transactional
    public ProductResponse update(
            Authentication authentication,
            UUID productId,
            UpdateProductRequest request) {
        Product product = findOwnedProduct(authentication, productId);
        ProductCategory category = findActiveCategory(request.categoryId());

        product.setCategory(category);
        product.setName(normalizeRequired(request.name()));
        product.setBrand(normalizeOptional(request.brand()));
        product.setDescription(normalizeOptional(request.description()));
        product.setPrice(request.price().setScale(2));
        product.setCondition(request.condition());
        product.setAvailabilityStatus(request.availability());
        return ProductResponse.from(productRepository.saveAndFlush(product));
    }

    @Transactional
    public ProductResponse pause(Authentication authentication, UUID productId) {
        return changePublicationStatus(
                authentication,
                productId,
                ProductPublicationStatus.ACTIVE,
                ProductPublicationStatus.PAUSED);
    }

    @Transactional
    public ProductResponse reactivate(Authentication authentication, UUID productId) {
        Product product = findOwnedProduct(authentication, productId);
        requirePublicationStatus(product, ProductPublicationStatus.PAUSED);
        if (product.getModerationStatus() == ProductModerationStatus.UNDER_REVIEW
                || product.getModerationStatus() == ProductModerationStatus.REJECTED) {
            throw conflict("A product under review or rejected cannot be reactivated.");
        }
        if (product.getShop() != null
                && product.getShop().getVerificationStatus() == ShopVerificationStatus.SUSPENDED) {
            throw conflict("A product from a suspended shop cannot be reactivated.");
        }
        product.setPublicationStatus(ProductPublicationStatus.ACTIVE);
        return ProductResponse.from(productRepository.saveAndFlush(product));
    }

    @Transactional
    public ProductResponse markSold(Authentication authentication, UUID productId) {
        Product product = findOwnedProduct(authentication, productId);
        if (product.getPublicationStatus() != ProductPublicationStatus.ACTIVE
                && product.getPublicationStatus() != ProductPublicationStatus.PAUSED) {
            throw conflict("Only active or paused products can be marked as sold.");
        }
        product.setPublicationStatus(ProductPublicationStatus.SOLD);
        return ProductResponse.from(productRepository.saveAndFlush(product));
    }

    @Transactional
    public ProductResponse addPhotos(
            Authentication authentication,
            UUID productId,
            List<MultipartFile> photos) {
        Product product = findOwnedProduct(authentication, productId);
        if (photos == null || photos.isEmpty()) {
            throw badRequest("At least one photo is required.");
        }
        validatePhotos(photos);
        List<ProductImage> existingPhotos =
                productImageRepository.findAllByProduct_IdOrderBySortOrderAsc(productId);
        if (existingPhotos.size() + photos.size() > MAX_PHOTOS) {
            throw badRequest("A product may have at most " + MAX_PHOTOS + " photos.");
        }
        addExistingPhotos(product, existingPhotos);
        int nextSortOrder = existingPhotos.stream()
                .mapToInt(ProductImage::getSortOrder)
                .max()
                .orElse(-1) + 1;

        List<Path> storedFiles = new ArrayList<>();
        try {
            storePhotos(product, photos, nextSortOrder, storedFiles);
            productRepository.flush();
        } catch (IOException | RuntimeException exception) {
            cleanupStoredFiles(storedFiles, exception);
            if (exception instanceof ResponseStatusException responseException) {
                throw responseException;
            }
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "The product photos could not be stored.",
                    exception);
        }
        return ProductResponse.from(product);
    }

    private void addExistingPhotos(Product product, List<ProductImage> existingPhotos) {
        List<ProductImage> productImages = product.getImages();
        for (ProductImage image : existingPhotos) {
            boolean alreadyPresent = productImages.stream()
                    .anyMatch(existing -> existing.getId().equals(image.getId()));
            if (!alreadyPresent) {
                productImages.add(image);
            }
        }
    }

    @Transactional
    public void deletePhoto(
            Authentication authentication,
            UUID productId,
            UUID photoId) {
        findOwnedProduct(authentication, productId);
        ProductImage image = productImageRepository.findByIdAndProduct_Id(photoId, productId)
                .orElseThrow(() -> notFound("Product photo not found."));
        Path file = resolveStoredPath(image);
        try {
            Files.deleteIfExists(file);
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "The product photo could not be deleted.",
                    exception);
        }
        productImageRepository.delete(image);
        productImageRepository.flush();
    }

    @Transactional(readOnly = true)
    public Resource getPhoto(UUID productId, UUID photoId) {
        var image = productImageRepository.findByIdAndProduct_Id(photoId, productId)
                .orElseThrow(() -> notFound("Product photo not found."));
        try {
            Path file = Path.of(image.getStoragePath()).normalize();
            if (!file.startsWith(uploadDirectory)) {
                throw notFound("Product photo not found.");
            }
            Resource resource = new UrlResource(file.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw notFound("Product photo not found.");
            }
            return resource;
        } catch (IOException exception) {
            throw notFound("Product photo not found.");
        }
    }

    private SellerOwner findSellerOwner(Authentication authentication) {
        SellerIdentity identity = findSellerIdentity(authentication);
        if (identity.artisan() != null) {
            Artisan account = identity.artisan();
            Shop shop = shopRepository.findByOwnerArtisan_Id(account.getId())
                    .orElseThrow(() -> new AccessDeniedException(
                            "Create a shop profile before publishing products."));
            ensureShopAvailable(shop);
            return new SellerOwner(null, account, shop);
        }
        if (identity.customer() != null) {
            Customer account = identity.customer();
            Shop shop = shopRepository.findByOwnerCustomer_Id(account.getId())
                    .orElseThrow(() -> new AccessDeniedException(
                            "Create a shop profile before publishing products."));
            ensureShopAvailable(shop);
            return new SellerOwner(account, null, shop);
        }
        throw new AccessDeniedException("Only customers and artisans may publish products.");
    }

    private SellerIdentity findSellerIdentity(Authentication authentication) {
        Collection<? extends GrantedAuthority> authorities = authentication.getAuthorities();
        boolean artisan = authorities.stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_ARTISAN"));
        boolean customer = authorities.stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_CUSTOMER"));

        if (artisan) {
            Artisan account = artisanRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (account.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return new SellerIdentity(null, account);
        }
        if (customer) {
            Customer account = customerRepository.findByIdentifier(authentication.getName())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            if (account.getStatus() != UserStatus.ACTIVE) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return new SellerIdentity(account, null);
        }
        throw new AccessDeniedException("Only customers and artisans may manage products.");
    }

    private Product findOwnedProduct(Authentication authentication, UUID productId) {
        SellerIdentity seller = findSellerIdentity(authentication);
        return seller.artisan() != null
                ? productRepository.findOwnedByArtisanForUpdate(productId, seller.artisan().getId())
                        .orElseThrow(() -> notFound("Product not found."))
                : productRepository.findOwnedByCustomerForUpdate(productId, seller.customer().getId())
                        .orElseThrow(() -> notFound("Product not found."));
    }

    private ProductCategory findActiveCategory(UUID categoryId) {
        ProductCategory category = categoryRepository.findByIdAndActiveTrue(categoryId)
                .orElseThrow(() -> notFound("Product category not found or inactive."));
        if (!hasActiveCategoryPath(category)) {
            throw badRequest("The product category or one of its parents is inactive.");
        }
        return category;
    }

    private ProductResponse changePublicationStatus(
            Authentication authentication,
            UUID productId,
            ProductPublicationStatus expected,
            ProductPublicationStatus target) {
        Product product = findOwnedProduct(authentication, productId);
        requirePublicationStatus(product, expected);
        product.setPublicationStatus(target);
        return ProductResponse.from(productRepository.saveAndFlush(product));
    }

    private void requirePublicationStatus(Product product, ProductPublicationStatus expected) {
        if (product.getPublicationStatus() != expected) {
            throw conflict("Product must be " + expected + " before this action.");
        }
    }

    private void ensureShopAvailable(Shop shop) {
        if (shop.getVerificationStatus() == ShopVerificationStatus.SUSPENDED) {
            throw new AccessDeniedException("Suspended shop profiles cannot publish products.");
        }
    }

    private boolean hasActiveCategoryPath(ProductCategory category) {
        ProductCategory current = category;
        while (current != null) {
            if (!current.isActive()) {
                return false;
            }
            current = current.getParent();
        }
        return true;
    }

    private void validatePhotos(List<MultipartFile> photos) {
        if (photos == null || photos.isEmpty()) {
            return;
        }
        if (photos.size() > MAX_PHOTOS) {
            throw badRequest("At most " + MAX_PHOTOS + " photos are allowed.");
        }
        for (MultipartFile photo : photos) {
            if (photo.isEmpty()) {
                throw badRequest("A photo cannot be empty.");
            }
            if (photo.getSize() > MAX_PHOTO_SIZE_BYTES) {
                throw badRequest("Each photo must not exceed 5 MB.");
            }
            if (!isAllowedImageType(photo)) {
                throw badRequest("Only JPEG, PNG and WebP photos are allowed.");
            }
        }
    }

    private boolean isAllowedImageType(MultipartFile photo) {
        String contentType = photo.getContentType();
        if (!("image/jpeg".equals(contentType)
                || "image/png".equals(contentType)
                || "image/webp".equals(contentType))) {
            return false;
        }
        try (InputStream input = photo.getInputStream()) {
            byte[] header = input.readNBytes(12);
            if ("image/jpeg".equals(contentType)) {
                return header.length >= 3
                        && (header[0] & 0xff) == 0xff
                        && (header[1] & 0xff) == 0xd8
                        && (header[2] & 0xff) == 0xff;
            }
            if ("image/png".equals(contentType)) {
                return header.length >= 8
                        && (header[0] & 0xff) == 0x89
                        && header[1] == 0x50
                        && header[2] == 0x4e
                        && header[3] == 0x47
                        && header[4] == 0x0d
                        && header[5] == 0x0a
                        && header[6] == 0x1a
                        && header[7] == 0x0a;
            }
            return header.length >= 12
                    && header[0] == 0x52
                    && header[1] == 0x49
                    && header[2] == 0x46
                    && header[3] == 0x46
                    && header[8] == 0x57
                    && header[9] == 0x45
                    && header[10] == 0x42
                    && header[11] == 0x50;
        } catch (IOException exception) {
            return false;
        }
    }

    private void storePhotos(
            Product product,
            List<MultipartFile> photos,
            int firstSortOrder,
            List<Path> storedFiles) throws IOException {
        if (photos == null || photos.isEmpty()) {
            return;
        }
        Path productDirectory = uploadDirectory.resolve(product.getId().toString()).normalize();
        Files.createDirectories(productDirectory);

        for (int index = 0; index < photos.size(); index++) {
            MultipartFile photo = photos.get(index);
            String extension = switch (photo.getContentType()) {
                case "image/jpeg" -> ".jpg";
                case "image/png" -> ".png";
                case "image/webp" -> ".webp";
                default -> throw badRequest("Only JPEG, PNG and WebP photos are allowed.");
            };
            String filename = UUID.randomUUID() + extension;
            Path target = productDirectory.resolve(filename).normalize();
            try (InputStream input = photo.getInputStream()) {
                Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
            }
            storedFiles.add(target);

            ProductImage image = new ProductImage();
            image.setProduct(product);
            image.setStoragePath(target.toString());
            image.setOriginalFilename(photo.getOriginalFilename());
            image.setContentType(photo.getContentType());
            image.setSizeBytes(photo.getSize());
            image.setSortOrder(firstSortOrder + index);
            product.getImages().add(productImageRepository.saveAndFlush(image));
        }
    }

    private void cleanupStoredFiles(List<Path> storedFiles, Exception failure) {
        for (Path storedFile : storedFiles) {
            try {
                Files.deleteIfExists(storedFile);
            } catch (IOException cleanupFailure) {
                failure.addSuppressed(cleanupFailure);
            }
        }
    }

    private Path resolveStoredPath(ProductImage image) {
        Path file = Path.of(image.getStoragePath()).toAbsolutePath().normalize();
        if (!file.startsWith(uploadDirectory)) {
            throw notFound("Product photo not found.");
        }
        return file;
    }

    private String normalizeRequired(String value) {
        return value.trim();
    }

    private String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private record SellerIdentity(Customer customer, Artisan artisan) {
    }

    private record SellerOwner(Customer customer, Artisan artisan, Shop shop) {
    }
}
