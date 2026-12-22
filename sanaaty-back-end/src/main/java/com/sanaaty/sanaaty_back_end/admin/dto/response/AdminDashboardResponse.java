package com.sanaaty.sanaaty_back_end.admin.dto.response;

public record AdminDashboardResponse(
        long totalCustomers,
        long activeCustomers,
        long suspendedCustomers,
        long totalArtisans,
        long activeArtisans,
        long suspendedArtisans,
        long pendingArtisans,
        long totalShops,
        long pendingShops,
        long verifiedShops,
        long suspendedShops,
        long totalProducts,
        long activeProducts,
        long soldProducts,
        long reportedProducts,
        long underReviewProducts,
        long openReports,
        long inReviewReports,
        long pendingReports) {
}
