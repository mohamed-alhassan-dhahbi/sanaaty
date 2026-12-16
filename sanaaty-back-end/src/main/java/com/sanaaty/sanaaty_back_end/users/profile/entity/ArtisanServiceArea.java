package com.sanaaty.sanaaty_back_end.users.profile.entity;

import java.util.UUID;

import com.sanaaty.sanaaty_back_end.users.entity.Artisan;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "artisan_service_areas",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_artisan_service_area",
                columnNames = {"artisan_id", "city", "area"}))
@Getter
@Setter
@NoArgsConstructor
public class ArtisanServiceArea {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "artisan_id", nullable = false)
    private Artisan artisan;

    @Column(name = "city", nullable = false, length = 100)
    private String city;

    @Column(name = "area", nullable = false, length = 150)
    private String area;
}
