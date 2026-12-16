package com.sanaaty.sanaaty_back_end.trades.repository;

import java.util.List;
import java.util.Collection;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;

public interface SpecialtyRepository extends JpaRepository<Specialty, UUID> {

    List<Specialty> findAllByTrade_IdOrderByNameAsc(UUID tradeId);

    List<Specialty> findAllByTrade_IdAndActiveTrueOrderByNameAsc(UUID tradeId);

    boolean existsByTrade_Id(UUID tradeId);

    boolean existsByTrade_IdAndName(UUID tradeId, String name);

    boolean existsByTrade_IdAndNameAndIdNot(UUID tradeId, String name, UUID id);

    List<Specialty> findAllByIdInAndTrade_IdAndActiveTrue(Collection<UUID> ids, UUID tradeId);
}
