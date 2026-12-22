package com.sanaaty.sanaaty_back_end.products.dto.request;

import java.math.BigDecimal;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductCondition;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateProductRequest(
        @NotBlank @Size(max = 200) String name,
        @Size(max = 5000) String description,
        @NotNull UUID categoryId,
        @NotNull @DecimalMin("0.0") @Digits(integer = 10, fraction = 2) BigDecimal price,
        @NotNull ProductCondition condition,
        @NotNull ProductAvailabilityStatus availability,
        @Size(max = 100) String brand) {

    public CreateProductRequest(
            String name,
            String description,
            UUID categoryId,
            BigDecimal price,
            ProductCondition condition,
            ProductAvailabilityStatus availability) {
        this(name, description, categoryId, price, condition, availability, null);
    }
}
