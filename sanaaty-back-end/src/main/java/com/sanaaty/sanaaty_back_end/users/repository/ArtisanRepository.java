package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

public interface ArtisanRepository extends JpaRepository<Artisan, UUID>, JpaSpecificationExecutor<Artisan> {

    Optional<Artisan> findByPhone(String phone);

    boolean existsByPhone(String phone);

    Optional<Artisan> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<Artisan> findByIdAndStatus(UUID id, UserStatus status);

}
