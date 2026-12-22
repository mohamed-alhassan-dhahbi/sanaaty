package com.sanaaty.sanaaty_back_end.users.dto.response;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.trades.dto.response.SpecialtyResponse;
import com.sanaaty.sanaaty_back_end.trades.dto.response.TradeResponse;
import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanOpeningHourResponse;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanServiceAreaResponse;
import com.sanaaty.sanaaty_back_end.users.profile.dto.response.ArtisanServiceResponse;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;

public record ArtisanPublicResponse(
        UUID id,
        String firstName,
        String lastName,
        VerificationStatus verificationStatus,
        String description,
        Integer experience,
        Instant createdAt,
        TradeResponse trade,
        List<SpecialtyResponse> specialties,
        List<ArtisanServiceResponse> services,
        List<ArtisanServiceAreaResponse> serviceAreas,
        List<ArtisanOpeningHourResponse> openingHours,
        Double distanceKm
) {

    public ArtisanPublicResponse(
            UUID id,
            String firstName,
            String lastName,
            VerificationStatus verificationStatus,
            String description,
            Integer experience,
            Instant createdAt,
            TradeResponse trade,
            List<SpecialtyResponse> specialties,
            List<ArtisanServiceResponse> services,
            List<ArtisanServiceAreaResponse> serviceAreas,
            List<ArtisanOpeningHourResponse> openingHours) {
        this(id, firstName, lastName, verificationStatus, description, experience,
                createdAt, trade, specialties, services, serviceAreas, openingHours, null);
    }

    public static ArtisanPublicResponse from(Artisan artisan) {
        return from(artisan, null);
    }

    public static ArtisanPublicResponse from(Artisan artisan, Double distanceKm) {
        Trade trade = artisan.getTrade();
        boolean tradeIsActive = trade != null && trade.isActive();
        return new ArtisanPublicResponse(
                artisan.getId(),
                artisan.getFirstName(),
                artisan.getLastName(),
                artisan.getVerified(),
                artisan.getDescription(),
                artisan.getExperience(),
                artisan.getCreatedAt(),
                tradeIsActive ? TradeResponse.from(trade) : null,
                tradeIsActive
                        ? artisan.getSpecialties().stream()
                                .filter(specialty -> specialty.isActive()
                                        && specialty.getTrade().getId().equals(trade.getId()))
                                .sorted(Comparator.comparing(Specialty::getName))
                                .map(SpecialtyResponse::from)
                                .toList()
                        : List.of(),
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
                distanceKm);
    }
}
