package com.sanaaty.sanaaty_back_end.users.entity;

import com.sanaaty.sanaaty_back_end.users.enums.VerificationStatus;

import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Table(name = "artisans")
public class Artisan extends User {
    
    @Column(name = "email", unique = true, length = 150)
    private String email;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "verified", nullable = false)
    private VerificationStatus verified = VerificationStatus.PENDING;
    
    @Column(name = "description", length = 150)
    private String description;
    
    @Column(name = "experience")
    private Integer experience;

}
