package com.sanaaty.sanaaty_back_end.geo.validation;

public record GeoSearchCriteria(
        double latitude,
        double longitude,
        double radiusKm,
        double radiusMeters) {
}
