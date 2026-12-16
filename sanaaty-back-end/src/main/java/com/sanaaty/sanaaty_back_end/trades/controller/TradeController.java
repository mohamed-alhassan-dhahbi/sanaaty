package com.sanaaty.sanaaty_back_end.trades.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.trades.dto.response.SpecialtyResponse;
import com.sanaaty.sanaaty_back_end.trades.dto.response.TradeResponse;
import com.sanaaty.sanaaty_back_end.trades.service.TradeCatalogService;

@RestController
@RequestMapping("/api/trades")
public class TradeController {

    private final TradeCatalogService tradeCatalogService;

    public TradeController(TradeCatalogService tradeCatalogService) {
        this.tradeCatalogService = tradeCatalogService;
    }

    @GetMapping
    public List<TradeResponse> getActiveTrades() {
        return tradeCatalogService.getActiveTrades();
    }

    @GetMapping("/{tradeId}/specialties")
    public List<SpecialtyResponse> getActiveSpecialties(@PathVariable UUID tradeId) {
        return tradeCatalogService.getActiveSpecialties(tradeId);
    }
}
