package com.sanaaty.sanaaty_back_end.auth.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import com.sanaaty.sanaaty_back_end.auth.entity.EmailOtp;
import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.auth.enums.EmailOtpPurpose;

import jakarta.persistence.LockModeType;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, UUID> {

    Optional<EmailOtp> findFirstByAccountTypeAndAccountIdAndPurposeOrderByCreatedAtDescIdDesc(
            AccountType accountType,
            UUID accountId,
            EmailOtpPurpose purpose);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<EmailOtp> findFirstByAccountTypeAndAccountIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDescIdDesc(
            AccountType accountType,
            UUID accountId,
            EmailOtpPurpose purpose);

    void deleteByAccountTypeAndAccountIdAndPurpose(
            AccountType accountType,
            UUID accountId,
            EmailOtpPurpose purpose);
}
