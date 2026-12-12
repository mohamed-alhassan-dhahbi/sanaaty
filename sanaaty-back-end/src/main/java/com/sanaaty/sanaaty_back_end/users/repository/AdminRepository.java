package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;

public interface AdminRepository extends JpaRepository<Admin, UUID> {
    
    Optional<Customer> findByPhone(String phone);

    boolean existsByPhone(String phone);
    
}
