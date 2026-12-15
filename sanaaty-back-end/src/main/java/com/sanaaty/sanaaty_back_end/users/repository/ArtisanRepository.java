package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;

public interface ArtisanRepository extends JpaRepository<Artisan, UUID> {

    Optional<Artisan> findByPhone(String phone);

    boolean existsByPhone(String phone);

    Optional<Artisan> findByEmail(String email);

    boolean existsByEmail(String email);

}
