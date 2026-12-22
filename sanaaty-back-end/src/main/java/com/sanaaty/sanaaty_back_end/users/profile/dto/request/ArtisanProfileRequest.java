package com.sanaaty.sanaaty_back_end.users.profile.dto.request;

import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record ArtisanProfileRequest(
        @NotNull UUID tradeId,
        @NotNull List<@NotNull UUID> specialtyIds,
        @NotNull List<@NotNull @Valid ArtisanServiceRequest> services,
        @NotNull List<@NotNull @Valid ArtisanServiceAreaRequest> serviceAreas,
        @NotNull List<@NotNull @Valid ArtisanOpeningHourRequest> openingHours,
        Double latitude,
        Double longitude
) {

    public ArtisanProfileRequest(
            UUID tradeId,
            List<UUID> specialtyIds,
            List<ArtisanServiceRequest> services,
            List<ArtisanServiceAreaRequest> serviceAreas,
            List<ArtisanOpeningHourRequest> openingHours) {
        this(tradeId, specialtyIds, services, serviceAreas, openingHours, null, null);
    }
}
