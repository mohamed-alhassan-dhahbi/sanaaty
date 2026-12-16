package com.sanaaty.sanaaty_back_end.trades.dto.response;

import java.time.Instant;
import java.util.UUID;

import com.sanaaty.sanaaty_back_end.trades.entity.Trade;

public record TradeResponse(
        UUID id,
        String name,
        String description,
        boolean active,
        Instant createdAt
) {

    public static TradeResponse from(Trade trade) {
        return new TradeResponse(
                trade.getId(),
                trade.getName(),
                trade.getDescription(),
                trade.isActive(),
                trade.getCreatedAt());
    }
}
