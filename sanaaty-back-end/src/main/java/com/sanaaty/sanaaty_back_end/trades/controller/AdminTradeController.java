package com.sanaaty.sanaaty_back_end.trades.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sanaaty.sanaaty_back_end.trades.dto.request.ActivationRequest;
import com.sanaaty.sanaaty_back_end.trades.dto.request.SpecialtyRequest;
import com.sanaaty.sanaaty_back_end.trades.dto.request.TradeRequest;
import com.sanaaty.sanaaty_back_end.trades.dto.response.SpecialtyResponse;
import com.sanaaty.sanaaty_back_end.trades.dto.response.TradeResponse;
import com.sanaaty.sanaaty_back_end.trades.service.TradeCatalogService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/admin")
public class AdminTradeController {

    private final TradeCatalogService tradeCatalogService;

    public AdminTradeController(TradeCatalogService tradeCatalogService) {
        this.tradeCatalogService = tradeCatalogService;
    }

    @GetMapping("/trades")
    @PreAuthorize("hasRole('ADMIN')")
    public List<TradeResponse> getTrades() {
        return tradeCatalogService.getAllTrades();
    }

    @PostMapping("/trades")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TradeResponse> createTrade(@Valid @RequestBody TradeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tradeCatalogService.createTrade(request));
    }

    @PutMapping("/trades/{tradeId}")
    @PreAuthorize("hasRole('ADMIN')")
    public TradeResponse updateTrade(
            @PathVariable UUID tradeId,
            @Valid @RequestBody TradeRequest request) {
        return tradeCatalogService.updateTrade(tradeId, request);
    }

    @PatchMapping("/trades/{tradeId}/activation")
    @PreAuthorize("hasRole('ADMIN')")
    public TradeResponse setTradeActive(
            @PathVariable UUID tradeId,
            @Valid @RequestBody ActivationRequest request) {
        return tradeCatalogService.setTradeActive(tradeId, request.active());
    }

    @DeleteMapping("/trades/{tradeId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteTrade(@PathVariable UUID tradeId) {
        tradeCatalogService.deleteTrade(tradeId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/trades/{tradeId}/specialties")
    @PreAuthorize("hasRole('ADMIN')")
    public List<SpecialtyResponse> getSpecialties(@PathVariable UUID tradeId) {
        return tradeCatalogService.getAllSpecialties(tradeId);
    }

    @PostMapping("/trades/{tradeId}/specialties")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SpecialtyResponse> createSpecialty(
            @PathVariable UUID tradeId,
            @Valid @RequestBody SpecialtyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(tradeCatalogService.createSpecialty(tradeId, request));
    }

    @PutMapping("/specialties/{specialtyId}")
    @PreAuthorize("hasRole('ADMIN')")
    public SpecialtyResponse updateSpecialty(
            @PathVariable UUID specialtyId,
            @Valid @RequestBody SpecialtyRequest request) {
        return tradeCatalogService.updateSpecialty(specialtyId, request);
    }

    @PatchMapping("/specialties/{specialtyId}/activation")
    @PreAuthorize("hasRole('ADMIN')")
    public SpecialtyResponse setSpecialtyActive(
            @PathVariable UUID specialtyId,
            @Valid @RequestBody ActivationRequest request) {
        return tradeCatalogService.setSpecialtyActive(specialtyId, request.active());
    }

    @DeleteMapping("/specialties/{specialtyId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteSpecialty(@PathVariable UUID specialtyId) {
        tradeCatalogService.deleteSpecialty(specialtyId);
        return ResponseEntity.noContent().build();
    }
}
