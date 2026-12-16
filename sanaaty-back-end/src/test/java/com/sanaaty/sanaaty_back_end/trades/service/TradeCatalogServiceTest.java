package com.sanaaty.sanaaty_back_end.trades.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.trades.dto.request.SpecialtyRequest;
import com.sanaaty.sanaaty_back_end.trades.dto.request.TradeRequest;
import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.trades.repository.SpecialtyRepository;
import com.sanaaty.sanaaty_back_end.trades.repository.TradeRepository;

class TradeCatalogServiceTest {

    private TradeRepository tradeRepository;
    private SpecialtyRepository specialtyRepository;
    private TradeCatalogService service;

    @BeforeEach
    void setUp() {
        tradeRepository = mock(TradeRepository.class);
        specialtyRepository = mock(SpecialtyRepository.class);
        service = new TradeCatalogService(tradeRepository, specialtyRepository);
    }

    @Test
    void publicTradeListContainsOnlyActiveTrades() {
        Trade trade = new Trade();
        trade.setId(UUID.randomUUID());
        trade.setName("Carpentry");
        trade.setActive(true);
        when(tradeRepository.findAllByActiveTrueOrderByNameAsc()).thenReturn(List.of(trade));

        var result = service.getActiveTrades();

        assertEquals(1, result.size());
        assertEquals("Carpentry", result.get(0).name());
        verify(tradeRepository).findAllByActiveTrueOrderByNameAsc();
    }

    @Test
    void publicSpecialtyLookupHidesInactiveTrade() {
        UUID tradeId = UUID.randomUUID();
        when(tradeRepository.findByIdAndActiveTrue(tradeId)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.getActiveSpecialties(tradeId));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(specialtyRepository, never()).findAllByTrade_IdAndActiveTrueOrderByNameAsc(tradeId);
    }

    @Test
    void createsTradeWithTrimmedName() {
        when(tradeRepository.saveAndFlush(any(Trade.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.createTrade(new TradeRequest("  Carpentry  ", "Woodwork"));

        assertEquals("Carpentry", response.name());
        assertEquals("Woodwork", response.description());
    }

    @Test
    void rejectsDuplicateTradeName() {
        when(tradeRepository.existsByName("Carpentry")).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.createTrade(new TradeRequest("Carpentry", null)));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(tradeRepository, never()).saveAndFlush(any(Trade.class));
    }

    @Test
    void createsSpecialtyUnderRequestedTrade() {
        UUID tradeId = UUID.randomUUID();
        Trade trade = new Trade();
        trade.setId(tradeId);
        when(tradeRepository.findById(tradeId)).thenReturn(Optional.of(trade));
        when(specialtyRepository.saveAndFlush(any(Specialty.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.createSpecialty(tradeId, new SpecialtyRequest("  Cabinetmaking  "));

        assertEquals(tradeId, response.tradeId());
        assertEquals("Cabinetmaking", response.name());
    }

    @Test
    void canDeactivateSpecialtyWithoutDeletingIt() {
        UUID specialtyId = UUID.randomUUID();
        Trade trade = new Trade();
        trade.setId(UUID.randomUUID());
        Specialty specialty = new Specialty();
        specialty.setId(specialtyId);
        specialty.setTrade(trade);
        specialty.setName("Cabinetmaking");
        specialty.setActive(true);
        when(specialtyRepository.findById(specialtyId)).thenReturn(Optional.of(specialty));
        when(specialtyRepository.save(specialty)).thenReturn(specialty);

        var response = service.setSpecialtyActive(specialtyId, false);

        assertFalse(response.active());
        verify(specialtyRepository).save(specialty);
    }

    @Test
    void preventsDeletingTradeThatStillHasSpecialties() {
        UUID tradeId = UUID.randomUUID();
        Trade trade = new Trade();
        trade.setId(tradeId);
        when(tradeRepository.findById(tradeId)).thenReturn(Optional.of(trade));
        when(specialtyRepository.existsByTrade_Id(tradeId)).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.deleteTrade(tradeId));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(tradeRepository, never()).delete(trade);
    }
}
