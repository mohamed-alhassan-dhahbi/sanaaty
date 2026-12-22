package com.sanaaty.sanaaty_back_end.categories.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.categories.dto.request.ProductCategoryRequest;
import com.sanaaty.sanaaty_back_end.categories.entity.ProductCategory;
import com.sanaaty.sanaaty_back_end.categories.repository.ProductCategoryRepository;

class ProductCategoryServiceTest {

    private ProductCategoryRepository categoryRepository;
    private ProductCategoryService service;

    @BeforeEach
    void setUp() {
        categoryRepository = mock(ProductCategoryRepository.class);
        service = new ProductCategoryService(categoryRepository);
    }

    @Test
    void createsRootCategoryWithTrimmedName() {
        when(categoryRepository.saveAndFlush(any(ProductCategory.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.createCategory(new ProductCategoryRequest("  Furniture  ", null));

        assertEquals("Furniture", response.name());
        assertEquals(null, response.parentId());
    }

    @Test
    void createsSubCategoryUnderParent() {
        UUID parentId = UUID.randomUUID();
        ProductCategory parent = category();
        parent.setId(parentId);
        parent.setName("Furniture");
        when(categoryRepository.findById(parentId)).thenReturn(Optional.of(parent));
        when(categoryRepository.saveAndFlush(any(ProductCategory.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.createCategory(
                new ProductCategoryRequest(" Chairs ", parentId));

        assertEquals("Chairs", response.name());
        assertEquals(parentId, response.parentId());
    }

    @Test
    void rejectsDuplicateNameUnderSameParent() {
        UUID parentId = UUID.randomUUID();
        ProductCategory parent = category();
        parent.setId(parentId);
        when(categoryRepository.findById(parentId)).thenReturn(Optional.of(parent));
        when(categoryRepository.existsByParent_IdAndNameIgnoreCase(parentId, "Chairs"))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.createCategory(new ProductCategoryRequest("Chairs", parentId)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(categoryRepository, never()).saveAndFlush(any(ProductCategory.class));
    }

    @Test
    void rejectsMoveBelowDescendant() {
        UUID categoryId = UUID.randomUUID();
        UUID childId = UUID.randomUUID();
        ProductCategory category = category();
        category.setId(categoryId);
        category.setName("Furniture");
        ProductCategory child = category();
        child.setId(childId);
        child.setName("Chairs");
        child.setParent(category);
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(categoryRepository.findById(childId)).thenReturn(Optional.of(child));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.updateCategory(
                        categoryId,
                        new ProductCategoryRequest("Furniture", childId)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    void publicListHidesCategoryWhoseAncestorIsInactive() {
        UUID rootId = UUID.randomUUID();
        UUID childId = UUID.randomUUID();
        ProductCategory root = category();
        root.setId(rootId);
        root.setName("Furniture");
        root.setActive(false);
        ProductCategory child = category();
        child.setId(childId);
        child.setName("Chairs");
        child.setParent(root);
        child.setActive(true);
        when(categoryRepository.findAllByActiveTrueOrderByNameAsc()).thenReturn(List.of(child));

        var response = service.getActiveCategories();

        assertFalse(response.stream().anyMatch(category -> category.id().equals(childId)));
    }

    @Test
    void preventsDeletingCategoryWithSubCategories() {
        UUID categoryId = UUID.randomUUID();
        ProductCategory category = category();
        category.setId(categoryId);
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(categoryRepository.existsByParent_Id(categoryId)).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteCategory(categoryId));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(categoryRepository, never()).delete(category);
    }

    private ProductCategory category() {
        ProductCategory category = new ProductCategory();
        category.setActive(true);
        return category;
    }
}
