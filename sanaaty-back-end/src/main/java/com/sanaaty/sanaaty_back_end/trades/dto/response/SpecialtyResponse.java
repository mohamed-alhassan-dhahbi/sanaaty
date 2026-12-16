package com.sanaaty.sanaaty_back_end.trades.dto.response;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;

public record SpecialtyResponse(
        UUID id,
        UUID tradeId,
        String name,
        boolean active
) {

    public static SpecialtyResponse from(Specialty specialty) {
        return new SpecialtyResponse(
                specialty.getId(),
                specialty.getTrade().getId(),
                specialty.getName(),
                specialty.isActive());
    }
}
