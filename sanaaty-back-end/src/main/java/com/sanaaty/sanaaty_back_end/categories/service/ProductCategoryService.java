package com.sanaaty.sanaaty_back_end.categories.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.dto.request.ProductCategoryRequest;
import com.sanaaty.sanaaty_back_end.categories.dto.response.ProductCategoryResponse;
import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;

@Service
public class ProductCategoryService {

    private final ProductCategoryRepository categoryRepository;

    public ProductCategoryService(ProductCategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductCategoryResponse> getActiveCategories() {
        List<ProductCategory> active = categoryRepository.findAllByActiveTrueOrderByNameAsc();
        Map<UUID, ProductCategory> activeById = new HashMap<>();
        active.forEach(category -> activeById.put(category.getId(), category));

        return active.stream()
                .filter(category -> hasActiveAncestor(category, activeById))
                .map(ProductCategoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductCategoryResponse> getAllCategories() {
        return categoryRepository.findAllByOrderByNameAsc().stream()
                .map(ProductCategoryResponse::from)
                .toList();
    }

    @Transactional
    public ProductCategoryResponse createCategory(ProductCategoryRequest request) {
        String name = normalize(request.name());
        ProductCategory parent = resolveParent(request.parentId());
        ensureNameAvailable(name, parent, null);

        ProductCategory category = new ProductCategory();
        category.setName(name);
        category.setParent(parent);
        category.setActive(true);
        return ProductCategoryResponse.from(saveCategory(category));
    }

    @Transactional
    public ProductCategoryResponse updateCategory(UUID categoryId, ProductCategoryRequest request) {
        ProductCategory category = findCategory(categoryId);
        String name = normalize(request.name());
        ProductCategory parent = resolveParent(request.parentId());

        if (parent != null && parent.getId().equals(categoryId)) {
            throw badRequest("A category cannot be its own parent.");
        }
        if (parent != null && wouldCreateCycle(category, parent)) {
            throw badRequest("A category cannot be moved below one of its descendants.");
        }
        ensureNameAvailable(name, parent, categoryId);

        category.setName(name);
        category.setParent(parent);
        return ProductCategoryResponse.from(saveCategory(category));
    }

    @Transactional
    public ProductCategoryResponse setCategoryActive(UUID categoryId, boolean active) {
        ProductCategory category = findCategory(categoryId);
        category.setActive(active);
        return ProductCategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(UUID categoryId) {
        ProductCategory category = findCategory(categoryId);
        if (categoryRepository.existsByParent_Id(categoryId)) {
            throw conflict("Move or delete this category's sub-categories before deleting it.");
        }
        try {
            categoryRepository.delete(category);
            categoryRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw conflict("The category is referenced and cannot be deleted.", exception);
        }
    }

    private boolean hasActiveAncestor(
            ProductCategory category,
            Map<UUID, ProductCategory> activeById) {
        ProductCategory current = category;
        while (current != null) {
            if (!activeById.containsKey(current.getId()) || !current.isActive()) {
                return false;
            }
            current = current.getParent();
        }
        return true;
    }

    private ProductCategory resolveParent(UUID parentId) {
        if (parentId == null) {
            return null;
        }
        return categoryRepository.findById(parentId)
                .orElseThrow(() -> notFound("Parent category not found."));
    }

    private void ensureNameAvailable(
            String name,
            ProductCategory parent,
            UUID excludedCategoryId) {
        boolean duplicate = parent == null
                ? (excludedCategoryId == null
                        ? categoryRepository.existsByParentIsNullAndNameIgnoreCase(name)
                        : categoryRepository.existsByParentIsNullAndNameIgnoreCaseAndIdNot(name, excludedCategoryId))
                : (excludedCategoryId == null
                        ? categoryRepository.existsByParent_IdAndNameIgnoreCase(parent.getId(), name)
                        : categoryRepository.existsByParent_IdAndNameIgnoreCaseAndIdNot(
                                parent.getId(), name, excludedCategoryId));
        if (duplicate) {
            throw conflict("A category with this name already exists under the same parent.");
        }
    }

    private boolean wouldCreateCycle(ProductCategory category, ProductCategory proposedParent) {
        ProductCategory current = proposedParent;
        while (current != null) {
            if (current.getId().equals(category.getId())) {
                return true;
            }
            current = current.getParent();
        }
        return false;
    }

    private ProductCategory findCategory(UUID categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> notFound("Product category not found."));
    }

    private ProductCategory saveCategory(ProductCategory category) {
        try {
            return categoryRepository.saveAndFlush(category);
        } catch (DataIntegrityViolationException exception) {
            throw conflict("A category with this name already exists under the same parent.", exception);
        }
    }

    private String normalize(String value) {
        return value.trim();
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

    private ResponseStatusException conflict(String message, Throwable cause) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message, cause);
    }
}
