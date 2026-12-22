package com.sanaaty.sanaaty_back_end.admin.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.products.enums.ProductAvailabilityStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductModerationStatus;
import com.sanaaty.sanaaty_back_end.products.enums.ProductPublicationStatus;

public record ProductModerationResponse(
        UUID productId,
        ProductPublicationStatus publicationStatus,
        ProductAvailabilityStatus availabilityStatus,
        ProductModerationStatus moderationStatus) {
}
