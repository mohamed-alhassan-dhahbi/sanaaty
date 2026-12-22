package com.sanaaty.sanaaty_back_end.reports.repository;

import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sanaaty.sanaaty_back_end.reports.entity.Report;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportStatus;
import com.sanaaty.sanaaty_back_end.reports.enums.ReportTargetType;

public interface ReportRepository extends JpaRepository<Report, UUID> {

    boolean existsByReporterCustomer_IdAndTargetTypeAndTargetIdAndStatusIn(
            UUID reporterCustomerId,
            ReportTargetType targetType,
            UUID targetId,
            Collection<ReportStatus> statuses);

    boolean existsByReporterArtisan_IdAndTargetTypeAndTargetIdAndStatusIn(
            UUID reporterArtisanId,
            ReportTargetType targetType,
            UUID targetId,
            Collection<ReportStatus> statuses);

    Page<Report> findAllByReporterCustomer_IdOrderByCreatedAtDesc(
            UUID reporterCustomerId,
            Pageable pageable);

    Page<Report> findAllByReporterArtisan_IdOrderByCreatedAtDesc(
            UUID reporterArtisanId,
            Pageable pageable);

    Page<Report> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<Report> findAllByStatusOrderByCreatedAtDesc(ReportStatus status, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select report from Report report where report.id = :id")
    Optional<Report> findByIdForUpdate(@Param("id") UUID id);

    long countByStatus(ReportStatus status);
}
