package com.sanaaty.sanaaty_back_end.geo.validation;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class GeoCoordinateValidatorTest {

    @Test
    void acceptsNullPairAndValidCoordinates() {
        assertDoesNotThrow(() -> GeoCoordinateValidator.validate(null, null));
        assertDoesNotThrow(() -> GeoCoordinateValidator.validate(36.8065, 10.1815));
        assertDoesNotThrow(() -> GeoCoordinateValidator.validate(-90.0, 180.0));
        assertDoesNotThrow(() -> GeoCoordinateValidator.validate(90.0, -180.0));
    }

    @Test
    void rejectsHalfNullOrOutOfRangeCoordinates() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validate(36.8, null))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validate(null, 10.1))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validate(90.01, 10.1))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validate(36.8, 180.01))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validate(Double.NaN, 10.1))
                .getStatusCode());
    }

    @Test
    void validatesSearchCriteriaAndRoundsDistanceKm() {
        assertEquals(null, GeoCoordinateValidator.validateSearch(null, null, null));

        GeoSearchCriteria defaults = GeoCoordinateValidator.validateSearch(36.8065, 10.1815, null);
        assertEquals(GeoCoordinateValidator.DEFAULT_RADIUS_KM, defaults.radiusKm());
        assertEquals(10_000.0, defaults.radiusMeters());

        GeoSearchCriteria custom = GeoCoordinateValidator.validateSearch(36.8065, 10.1815, 25.0);
        assertEquals(25.0, custom.radiusKm());
        assertEquals(25_000.0, custom.radiusMeters());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validateSearch(null, null, 10.0))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validateSearch(36.8, 10.1, 0.1))
                .getStatusCode());

        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(
                ResponseStatusException.class,
                () -> GeoCoordinateValidator.validateSearch(36.8, 10.1, 201.0))
                .getStatusCode());

        assertEquals(2.3, GeoCoordinateValidator.roundDistanceKm(2340.0));
        assertEquals(null, GeoCoordinateValidator.roundDistanceKm(null));
    }
}
