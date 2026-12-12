package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;

public interface ArtisanRepository extends JpaRepository<Artisan, UUID> {
    
    Optional<Customer> findByPhone(String phone);

    boolean existsByPhone(String phone);   

}
