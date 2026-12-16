package com.sanaaty.sanaaty_back_end.trades.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.trades.entity.Trade;

public interface TradeRepository extends JpaRepository<Trade, UUID> {

    List<Trade> findAllByActiveTrueOrderByNameAsc();

    List<Trade> findAllByOrderByNameAsc();

    Optional<Trade> findByIdAndActiveTrue(UUID id);

    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, UUID id);
}
