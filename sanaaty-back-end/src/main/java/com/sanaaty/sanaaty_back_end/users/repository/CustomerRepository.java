package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;

public interface CustomerRepository extends JpaRepository<Customer, UUID> {

    Optional<Customer> findByPhone(String phone);

    boolean existsByPhone(String phone);

    Optional<Customer> findByEmail(String email);

    boolean existsByEmail(String email);

    default Optional<Customer> findByIdentifier(String identifier) {
        return findByPhone(identifier).or(() -> findByEmail(identifier));
    }

    long countByStatus(UserStatus status);

    @Query("""
            select c from Customer c
            where (:status is null or c.status = :status)
              and (:hasKeyword = false
                or lower(c.firstName) like lower(concat('%', :keyword, '%'))
                or lower(c.lastName) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(c.email, '')) like lower(concat('%', :keyword, '%'))
                or lower(c.phone) like lower(concat('%', :keyword, '%')))
            order by c.createdAt desc, c.id desc
            """)
    Page<Customer> searchAdmin(
            @Param("status") UserStatus status,
            @Param("hasKeyword") boolean hasKeyword,
            @Param("keyword") String keyword,
            Pageable pageable);

}
