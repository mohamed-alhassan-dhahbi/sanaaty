package com.sanaaty.sanaaty_back_end.requests.repository;

import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.requests.entity.ServiceRequest;

public interface ServiceRequestRepository extends JpaRepository<ServiceRequest, UUID> {

    Page<ServiceRequest> findAllByCustomer_Id(UUID customerId, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Page<ServiceRequest> findAllByArtisan_Id(UUID artisanId, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ServiceRequest> findByIdAndArtisan_Id(UUID requestId, UUID artisanId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<ServiceRequest> findByIdAndCustomer_Id(UUID requestId, UUID customerId);
}
