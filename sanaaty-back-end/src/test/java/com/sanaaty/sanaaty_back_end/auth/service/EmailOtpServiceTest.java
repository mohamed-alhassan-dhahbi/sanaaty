package com.sanaaty.sanaaty_back_end.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import com.sanaaty.sanaaty_back_end.auth.entity.EmailOtp;
import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.auth.enums.EmailOtpPurpose;
import com.sanaaty.sanaaty_back_end.auth.repository.EmailOtpRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;

class EmailOtpServiceTest {

    private static final Pattern CODE_PATTERN = Pattern.compile(" : ([0-9]{8})");

    private EmailOtpRepository repository;
    private JavaMailSender mailSender;
    private EmailOtpService service;

    @BeforeEach
    void setUp() {
        repository = mock(EmailOtpRepository.class);
        mailSender = mock(JavaMailSender.class);
        service = new EmailOtpService(repository, mailSender, "noreply@example.test");
    }

    @Test
    void sendsOnlyHashedEightDigitCodeWithTenMinuteExpiry() throws Exception {
        Customer customer = customer();
        when(repository.findFirstByAccountTypeAndAccountIdAndPurposeOrderByCreatedAtDescIdDesc(
                AccountType.CUSTOMER, customer.getId(), EmailOtpPurpose.EMAIL_VERIFICATION))
                .thenReturn(Optional.empty());

        assertTrue(service.issue(customer, AccountType.CUSTOMER, EmailOtpPurpose.EMAIL_VERIFICATION));

        var otpCaptor = org.mockito.ArgumentCaptor.forClass(EmailOtp.class);
        verify(repository).save(otpCaptor.capture());
        EmailOtp storedOtp = otpCaptor.getValue();
        var messageCaptor = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(messageCaptor.capture());

        Matcher matcher = CODE_PATTERN.matcher(messageCaptor.getValue().getText());
        assertTrue(matcher.find());
        String code = matcher.group(1);
        assertEquals(64, storedOtp.getCodeHash().length());
        assertFalse(storedOtp.getCodeHash().equals(code));
        assertEquals(600, storedOtp.getExpiresAt().getEpochSecond() - storedOtp.getCreatedAt().getEpochSecond());
        assertEquals(customer.getEmail(), messageCaptor.getValue().getTo()[0]);
    }

    @Test
    void acceptsOtpOnlyOnce() throws Exception {
        Customer customer = customer();
        when(repository.findFirstByAccountTypeAndAccountIdAndPurposeOrderByCreatedAtDescIdDesc(
                AccountType.CUSTOMER, customer.getId(), EmailOtpPurpose.PASSWORD_RESET))
                .thenReturn(Optional.empty());
        service.issue(customer, AccountType.CUSTOMER, EmailOtpPurpose.PASSWORD_RESET);

        var otpCaptor = org.mockito.ArgumentCaptor.forClass(EmailOtp.class);
        verify(repository).save(otpCaptor.capture());
        EmailOtp storedOtp = otpCaptor.getValue();
        var messageCaptor = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(messageCaptor.capture());
        Matcher matcher = CODE_PATTERN.matcher(messageCaptor.getValue().getText());
        assertTrue(matcher.find());
        String code = matcher.group(1);

        when(repository.findFirstByAccountTypeAndAccountIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDescIdDesc(
                AccountType.CUSTOMER, customer.getId(), EmailOtpPurpose.PASSWORD_RESET))
                .thenReturn(Optional.of(storedOtp))
                .thenReturn(Optional.empty());

        assertTrue(service.consume(
                AccountType.CUSTOMER, customer.getId(), EmailOtpPurpose.PASSWORD_RESET, code));
        assertNotNull(storedOtp.getConsumedAt());
        assertFalse(service.consume(
                AccountType.CUSTOMER, customer.getId(), EmailOtpPurpose.PASSWORD_RESET, code));
    }

    @Test
    void stopsAcceptingCodesAfterFiveInvalidAttempts() throws Exception {
        UUID accountId = UUID.randomUUID();
        EmailOtp otp = new EmailOtp();
        otp.setAccountType(AccountType.CUSTOMER);
        otp.setAccountId(accountId);
        otp.setPurpose(EmailOtpPurpose.EMAIL_VERIFICATION);
        otp.setCodeHash(hash("87654321"));
        otp.setCreatedAt(java.time.Instant.now());
        otp.setExpiresAt(java.time.Instant.now().plusSeconds(600));
        when(repository.findFirstByAccountTypeAndAccountIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDescIdDesc(
                AccountType.CUSTOMER, accountId, EmailOtpPurpose.EMAIL_VERIFICATION))
                .thenReturn(Optional.of(otp));

        for (int attempt = 0; attempt < 5; attempt++) {
            assertFalse(service.consume(
                    AccountType.CUSTOMER, accountId, EmailOtpPurpose.EMAIL_VERIFICATION, "00000000"));
        }

        assertEquals(5, otp.getAttempts());
        assertNotNull(otp.getConsumedAt());
    }

    private Customer customer() {
        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setEmail("customer@example.test");
        return customer;
    }

    private String hash(String value) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(value.getBytes(StandardCharsets.UTF_8)));
    }
}
