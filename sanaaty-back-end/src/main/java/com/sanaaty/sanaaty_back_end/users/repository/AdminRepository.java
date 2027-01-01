package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.users.entity.Admin;

public interface AdminRepository extends JpaRepository<Admin, UUID> {

    Optional<Admin> findByPhone(String phone);

    boolean existsByPhone(String phone);

    Optional<Admin> findByEmail(String email);

    boolean existsByEmail(String email);

    default Optional<Admin> findByIdentifier(String identifier) {
        return findByPhone(identifier).or(() -> findByEmail(identifier));
    }

}
