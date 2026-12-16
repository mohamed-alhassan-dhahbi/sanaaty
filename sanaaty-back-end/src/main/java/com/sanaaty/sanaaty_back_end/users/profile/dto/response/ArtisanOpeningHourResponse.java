package com.sanaaty.sanaaty_back_end.users.profile.dto.response;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOpeningHour;

public record ArtisanOpeningHourResponse(
        UUID id,
        DayOfWeek dayOfWeek,
        LocalTime opensAt,
        LocalTime closesAt
) {

    public static ArtisanOpeningHourResponse from(ArtisanOpeningHour openingHour) {
        return new ArtisanOpeningHourResponse(
                openingHour.getId(),
                openingHour.getDayOfWeek(),
                openingHour.getOpensAt(),
                openingHour.getClosesAt());
    }
}
