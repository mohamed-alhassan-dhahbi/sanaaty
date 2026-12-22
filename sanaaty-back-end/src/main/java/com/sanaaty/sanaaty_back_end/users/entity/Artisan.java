package com.sanaaty.sanaaty_back_end.users.entity;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import com.sanaaty.sanaaty_back_end.trades.entity.Specialty;
import com.sanaaty.sanaaty_back_end.trades.entity.Trade;
import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOpeningHour;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanOfferedService;
import com.sanaaty.sanaaty_back_end.users.profile.entity.ArtisanServiceArea;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "artisans")
public class Artisan extends User {
    
    @Enumerated(EnumType.STRING)
    @Column(name = "verified", nullable = false)
    private VerificationStatus verified = VerificationStatus.PENDING;
    
    @Column(name = "description", length = 150)
    private String description;
    
    @Column(name = "experience")
    private Integer experience;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trade_id")
    private Trade trade;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "artisan_specialties",
            joinColumns = @JoinColumn(name = "artisan_id"),
            inverseJoinColumns = @JoinColumn(name = "specialty_id"))
    private Set<Specialty> specialties = new LinkedHashSet<>();

    @OneToMany(mappedBy = "artisan", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ArtisanOfferedService> services = new ArrayList<>();

    @OneToMany(mappedBy = "artisan", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ArtisanServiceArea> serviceAreas = new ArrayList<>();

    @OneToMany(mappedBy = "artisan", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ArtisanOpeningHour> openingHours = new ArrayList<>();

}
