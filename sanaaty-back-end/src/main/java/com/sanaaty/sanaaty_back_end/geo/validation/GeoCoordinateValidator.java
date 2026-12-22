package com.sanaaty.sanaaty_back_end.geo.validation;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class GeoCoordinateValidator {

    public static final double DEFAULT_RADIUS_KM = 10.0;
    public static final double MIN_RADIUS_KM = 0.5;
    public static final double MAX_RADIUS_KM = 200.0;

    private GeoCoordinateValidator() {
    }

    public static void validate(Double latitude, Double longitude) {
        if (latitude == null && longitude == null) {
            return;
        }
        if (latitude == null || longitude == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "latitude and longitude must both be provided.");
        }
        if (!Double.isFinite(latitude) || latitude < -90.0 || latitude > 90.0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "latitude must be between -90 and 90.");
        }
        if (!Double.isFinite(longitude) || longitude < -180.0 || longitude > 180.0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "longitude must be between -180 and 180.");
        }
    }

    public static GeoSearchCriteria validateSearch(
            Double latitude,
            Double longitude,
            Double radiusKm) {
        validate(latitude, longitude);
        if (latitude == null) {
            if (radiusKm != null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "radiusKm requires latitude and longitude.");
            }
            return null;
        }

        double effectiveRadiusKm = radiusKm == null ? DEFAULT_RADIUS_KM : radiusKm;
        if (!Double.isFinite(effectiveRadiusKm)
                || effectiveRadiusKm < MIN_RADIUS_KM
                || effectiveRadiusKm > MAX_RADIUS_KM) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "radiusKm must be between " + MIN_RADIUS_KM + " and " + MAX_RADIUS_KM + ".");
        }
        return new GeoSearchCriteria(
                latitude,
                longitude,
                effectiveRadiusKm,
                effectiveRadiusKm * 1000.0);
    }

    public static Double roundDistanceKm(Double distanceMeters) {
        if (distanceMeters == null || !Double.isFinite(distanceMeters)) {
            return null;
        }
        return Math.round((distanceMeters / 1000.0) * 10.0) / 10.0;
    }
}
