package com.sanaaty.sanaaty_back_end.users.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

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

}
