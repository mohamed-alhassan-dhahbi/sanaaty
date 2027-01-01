package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

public interface ArtisanRepository extends JpaRepository<Artisan, UUID>, JpaSpecificationExecutor<Artisan> {

    Optional<Artisan> findByPhone(String phone);

    boolean existsByPhone(String phone);

    Optional<Artisan> findByEmail(String email);

    boolean existsByEmail(String email);

    default Optional<Artisan> findByIdentifier(String identifier) {
        return findByPhone(identifier).or(() -> findByEmail(identifier));
    }

    Optional<Artisan> findByIdAndStatus(UUID id, UserStatus status);

    long countByStatus(UserStatus status);

    long countByVerified(VerificationStatus verified);

    @Query(value = """
            SELECT a.id,
                   ST_Distance(
                       a.location,
                       ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography
                   ) AS distance_meters
            FROM artisans a
            WHERE a.status = 'ACTIVE'
              AND a.location IS NOT NULL
              AND ST_DWithin(
                    a.location,
                    ST_SetSRID(ST_MakePoint(:longitude, :latitude), 4326)::geography,
                    :radiusMeters
                  )
            ORDER BY distance_meters ASC, a.id ASC
            """, nativeQuery = true)
    List<Object[]> findNearbyActiveIdsAndDistances(
            @Param("latitude") double latitude,
            @Param("longitude") double longitude,
            @Param("radiusMeters") double radiusMeters);

    @Query(value = """
            select a from Artisan a
            left join fetch a.trade t
            where (:status is null or a.status = :status)
              and (:verificationStatus is null or a.verified = :verificationStatus)
              and (:hasKeyword = false
                or lower(a.firstName) like lower(concat('%', :keyword, '%'))
                or lower(a.lastName) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(a.email, '')) like lower(concat('%', :keyword, '%'))
                or lower(a.phone) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(t.name, '')) like lower(concat('%', :keyword, '%')))
            order by a.createdAt desc, a.id desc
            """, countQuery = """
            select count(a) from Artisan a
            left join a.trade t
            where (:status is null or a.status = :status)
              and (:verificationStatus is null or a.verified = :verificationStatus)
              and (:hasKeyword = false
                or lower(a.firstName) like lower(concat('%', :keyword, '%'))
                or lower(a.lastName) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(a.email, '')) like lower(concat('%', :keyword, '%'))
                or lower(a.phone) like lower(concat('%', :keyword, '%'))
                or lower(coalesce(t.name, '')) like lower(concat('%', :keyword, '%')))
            """)
    Page<Artisan> searchAdmin(
            @Param("status") UserStatus status,
            @Param("verificationStatus") VerificationStatus verificationStatus,
            @Param("hasKeyword") boolean hasKeyword,
            @Param("keyword") String keyword,
            Pageable pageable);

}
