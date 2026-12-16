package com.sanaaty.sanaaty_back_end.trades.service;

import java.util.List;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.sanaaty.sanaaty_back_end.trades.dto.request.SpecialtyRequest;
import com.sanaaty.sanaaty_back_end.trades.dto.request.TradeRequest;
import com.sanaaty.sanaaty_back_end.trades.dto.response.SpecialtyResponse;
import com.sanaaty.sanaaty_back_end.trades.dto.response.TradeResponse;
import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.trades.repository.SpecialtyRepository;
import com.sanaaty.sanaaty_back_end.trades.repository.TradeRepository;

@Service
public class TradeCatalogService {

    private final TradeRepository tradeRepository;
    private final SpecialtyRepository specialtyRepository;

    public TradeCatalogService(
            TradeRepository tradeRepository,
            SpecialtyRepository specialtyRepository) {
        this.tradeRepository = tradeRepository;
        this.specialtyRepository = specialtyRepository;
    }

    @Transactional(readOnly = true)
    public List<TradeResponse> getActiveTrades() {
        return tradeRepository.findAllByActiveTrueOrderByNameAsc().stream()
                .map(TradeResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SpecialtyResponse> getActiveSpecialties(UUID tradeId) {
        tradeRepository.findByIdAndActiveTrue(tradeId)
                .orElseThrow(() -> notFound("Active trade not found."));
        return specialtyRepository.findAllByTrade_IdAndActiveTrueOrderByNameAsc(tradeId).stream()
                .map(SpecialtyResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TradeResponse> getAllTrades() {
        return tradeRepository.findAllByOrderByNameAsc().stream()
                .map(TradeResponse::from)
                .toList();
    }

    @Transactional
    public TradeResponse createTrade(TradeRequest request) {
        String name = normalize(request.name());
        if (tradeRepository.existsByName(name)) {
            throw conflict("A trade with this name already exists.");
        }

        Trade trade = new Trade();
        trade.setName(name);
        trade.setDescription(request.description());
        return TradeResponse.from(saveTrade(trade, "A trade with this name already exists."));
    }

    @Transactional
    public TradeResponse updateTrade(UUID tradeId, TradeRequest request) {
        Trade trade = findTrade(tradeId);
        String name = normalize(request.name());
        if (tradeRepository.existsByNameAndIdNot(name, tradeId)) {
            throw conflict("A trade with this name already exists.");
        }

        trade.setName(name);
        trade.setDescription(request.description());
        return TradeResponse.from(saveTrade(trade, "A trade with this name already exists."));
    }

    @Transactional
    public TradeResponse setTradeActive(UUID tradeId, boolean active) {
        Trade trade = findTrade(tradeId);
        trade.setActive(active);
        return TradeResponse.from(tradeRepository.save(trade));
    }

    @Transactional
    public void deleteTrade(UUID tradeId) {
        Trade trade = findTrade(tradeId);
        if (specialtyRepository.existsByTrade_Id(tradeId)) {
            throw conflict("Delete or move this trade's specialties before deleting the trade.");
        }
        try {
            tradeRepository.delete(trade);
            tradeRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw conflict("The trade is referenced and cannot be deleted.", exception);
        }
    }

    @Transactional(readOnly = true)
    public List<SpecialtyResponse> getAllSpecialties(UUID tradeId) {
        ensureTradeExists(tradeId);
        return specialtyRepository.findAllByTrade_IdOrderByNameAsc(tradeId).stream()
                .map(SpecialtyResponse::from)
                .toList();
    }

    @Transactional
    public SpecialtyResponse createSpecialty(UUID tradeId, SpecialtyRequest request) {
        Trade trade = findTrade(tradeId);
        String name = normalize(request.name());
        if (specialtyRepository.existsByTrade_IdAndName(tradeId, name)) {
            throw conflict("A specialty with this name already exists for the trade.");
        }

        Specialty specialty = new Specialty();
        specialty.setTrade(trade);
        specialty.setName(name);
        return SpecialtyResponse.from(
                saveSpecialty(specialty, "A specialty with this name already exists for the trade."));
    }

    @Transactional
    public SpecialtyResponse updateSpecialty(UUID specialtyId, SpecialtyRequest request) {
        Specialty specialty = findSpecialty(specialtyId);
        String name = normalize(request.name());
        UUID tradeId = specialty.getTrade().getId();
        if (specialtyRepository.existsByTrade_IdAndNameAndIdNot(tradeId, name, specialtyId)) {
            throw conflict("A specialty with this name already exists for the trade.");
        }

        specialty.setName(name);
        return SpecialtyResponse.from(
                saveSpecialty(specialty, "A specialty with this name already exists for the trade."));
    }

    @Transactional
    public SpecialtyResponse setSpecialtyActive(UUID specialtyId, boolean active) {
        Specialty specialty = findSpecialty(specialtyId);
        specialty.setActive(active);
        return SpecialtyResponse.from(specialtyRepository.save(specialty));
    }

    @Transactional
    public void deleteSpecialty(UUID specialtyId) {
        try {
            specialtyRepository.delete(findSpecialty(specialtyId));
            specialtyRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw conflict("The specialty is referenced and cannot be deleted.", exception);
        }
    }

    private Trade saveTrade(Trade trade, String conflictMessage) {
        try {
            return tradeRepository.saveAndFlush(trade);
        } catch (DataIntegrityViolationException exception) {
            throw conflict(conflictMessage, exception);
        }
    }

    private Specialty saveSpecialty(Specialty specialty, String conflictMessage) {
        try {
            return specialtyRepository.saveAndFlush(specialty);
        } catch (DataIntegrityViolationException exception) {
            throw conflict(conflictMessage, exception);
        }
    }

    private Trade findTrade(UUID tradeId) {
        return tradeRepository.findById(tradeId)
                .orElseThrow(() -> notFound("Trade not found."));
    }

    private void ensureTradeExists(UUID tradeId) {
        if (!tradeRepository.existsById(tradeId)) {
            throw notFound("Trade not found.");
        }
    }

    private Specialty findSpecialty(UUID specialtyId) {
        return specialtyRepository.findById(specialtyId)
                .orElseThrow(() -> notFound("Specialty not found."));
    }

    private String normalize(String value) {
        return value.trim();
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private ResponseStatusException conflict(String message, Throwable cause) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message, cause);
    }
}
