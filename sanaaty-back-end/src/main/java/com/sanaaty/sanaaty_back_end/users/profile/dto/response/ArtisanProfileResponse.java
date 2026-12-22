package com.sanaaty.sanaaty_back_end.users.profile.dto.response;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.trades.dto.response.SpecialtyResponse;
import com.sanaaty.sanaaty_back_end.trades.dto.response.TradeResponse;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;

public record ArtisanProfileResponse(
        UUID artisanId,
        TradeResponse trade,
        List<SpecialtyResponse> specialties,
        List<ArtisanServiceResponse> services,
        List<ArtisanServiceAreaResponse> serviceAreas,
        List<ArtisanOpeningHourResponse> openingHours,
        VerificationStatus verificationStatus,
        Double latitude,
        Double longitude
) {

    public ArtisanProfileResponse(
            UUID artisanId,
            TradeResponse trade,
            List<SpecialtyResponse> specialties,
            List<ArtisanServiceResponse> services,
            List<ArtisanServiceAreaResponse> serviceAreas,
            List<ArtisanOpeningHourResponse> openingHours,
            VerificationStatus verificationStatus) {
        this(artisanId, trade, specialties, services, serviceAreas, openingHours, verificationStatus, null, null);
    }

    public static ArtisanProfileResponse from(Artisan artisan) {
        return new ArtisanProfileResponse(
                artisan.getId(),
                artisan.getTrade() == null ? null : TradeResponse.from(artisan.getTrade()),
                artisan.getSpecialties().stream()
                        .sorted(Comparator.comparing(specialty -> specialty.getName()))
                        .map(SpecialtyResponse::from)
                        .toList(),
                artisan.getServices().stream()
                        .sorted(Comparator.comparing(service -> service.getName()))
                        .map(ArtisanServiceResponse::from)
                        .toList(),
                artisan.getServiceAreas().stream()
                        .sorted(Comparator.comparing(ArtisanServiceArea::getCity)
                                .thenComparing(ArtisanServiceArea::getArea))
                        .map(ArtisanServiceAreaResponse::from)
                        .toList(),
                artisan.getOpeningHours().stream()
                        .sorted(Comparator.comparingInt(openingHour ->
                                openingHour.getDayOfWeek().getValue()))
                        .map(ArtisanOpeningHourResponse::from)
                        .toList(),
                artisan.getVerified(),
                artisan.getLatitude(),
                artisan.getLongitude());
    }
}
