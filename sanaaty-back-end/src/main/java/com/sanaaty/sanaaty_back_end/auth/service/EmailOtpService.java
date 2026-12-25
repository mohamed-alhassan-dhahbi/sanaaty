package com.sanaaty.sanaaty_back_end.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sanaaty.sanaaty_back_end.auth.entity.EmailOtp;
import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.auth.enums.EmailOtpPurpose;
import com.sanaaty.sanaaty_back_end.auth.repository.EmailOtpRepository;
import com.sanaaty.sanaaty_back_end.users.entity.User;

@Service
public class EmailOtpService {

    private static final Duration CODE_LIFETIME = Duration.ofMinutes(10);
    private static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);
    private static final int MAX_ATTEMPTS = 5;
    private static final int CODE_BOUND = 100_000_000;

    private final EmailOtpRepository emailOtpRepository;
    private final JavaMailSender mailSender;
    private final String fromAddress;
    private final SecureRandom secureRandom = new SecureRandom();

    public EmailOtpService(
            EmailOtpRepository emailOtpRepository,
            JavaMailSender mailSender,
            @Value("${app.mail.from}") String fromAddress) {
        this.emailOtpRepository = emailOtpRepository;
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
    }

    @Transactional(noRollbackFor = org.springframework.mail.MailException.class)
    public boolean issue(User account, AccountType accountType, EmailOtpPurpose purpose) {
        Instant now = Instant.now();
        Optional<EmailOtp> latest = emailOtpRepository
                .findFirstByAccountTypeAndAccountIdAndPurposeOrderByCreatedAtDescIdDesc(
                        accountType, account.getId(), purpose);
        if (latest.isPresent() && latest.get().getCreatedAt().plus(RESEND_COOLDOWN).isAfter(now)) {
            return false;
        }

        emailOtpRepository.deleteByAccountTypeAndAccountIdAndPurpose(
                accountType, account.getId(), purpose);

        String code = String.format(Locale.ROOT, "%08d", secureRandom.nextInt(CODE_BOUND));
        EmailOtp otp = new EmailOtp();
        otp.setAccountType(accountType);
        otp.setAccountId(account.getId());
        otp.setPurpose(purpose);
        otp.setCodeHash(hash(code));
        otp.setCreatedAt(now);
        otp.setExpiresAt(now.plus(CODE_LIFETIME));
        emailOtpRepository.save(otp);

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(account.getEmail());
        message.setSubject(subjectFor(purpose));
        message.setText(messageFor(purpose, code));
        mailSender.send(message);
        return true;
    }

    @Transactional
    public void discard(AccountType accountType, UUID accountId, EmailOtpPurpose purpose) {
        emailOtpRepository.deleteByAccountTypeAndAccountIdAndPurpose(accountType, accountId, purpose);
    }

    /**
     * Notifies an existing account holder when a registration attempt uses their email or phone.
     */
    public void sendExistingAccountAttemptNotice(User account) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(account.getEmail());
        message.setSubject("Tentative d'inscription avec vos informations Sana3ty");
        message.setText("Bonjour,\n\nUne tentative de création de compte a été effectuée avec "
                + "votre adresse e-mail ou votre numéro de téléphone.\n"
                + "Un compte Sana3ty existe déjà avec ces informations : vous pouvez vous connecter "
                + "directement ou réinitialiser votre mot de passe si nécessaire.\n\n"
                + "Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer ce message.\n");
        mailSender.send(message);
    }

    @Transactional
    public boolean consume(
            AccountType accountType,
            UUID accountId,
            EmailOtpPurpose purpose,
            String suppliedCode) {
        Optional<EmailOtp> result = emailOtpRepository
                .findFirstByAccountTypeAndAccountIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDescIdDesc(
                        accountType, accountId, purpose);
        if (result.isEmpty()) {
            return false;
        }

        EmailOtp otp = result.get();
        Instant now = Instant.now();
        if (!otp.getExpiresAt().isAfter(now) || otp.getAttempts() >= MAX_ATTEMPTS) {
            otp.setConsumedAt(now);
            emailOtpRepository.save(otp);
            return false;
        }

        if (!MessageDigest.isEqual(
                hash(suppliedCode).getBytes(StandardCharsets.US_ASCII),
                otp.getCodeHash().getBytes(StandardCharsets.US_ASCII))) {
            otp.setAttempts(otp.getAttempts() + 1);
            if (otp.getAttempts() >= MAX_ATTEMPTS) {
                otp.setConsumedAt(now);
            }
            emailOtpRepository.save(otp);
            return false;
        }

        otp.setConsumedAt(now);
        emailOtpRepository.save(otp);
        return true;
    }

    private String subjectFor(EmailOtpPurpose purpose) {
        return purpose == EmailOtpPurpose.EMAIL_VERIFICATION
                ? "Vérification de votre adresse e-mail Sana3ty"
                : "Code de réinitialisation du mot de passe Sana3ty";
    }

    private String messageFor(EmailOtpPurpose purpose, String code) {
        String action = purpose == EmailOtpPurpose.EMAIL_VERIFICATION
                ? "vérifier votre adresse e-mail"
                : "réinitialiser votre mot de passe";
        return "Bonjour,\n\nUtilisez ce code pour " + action + " : " + code
                + "\n\nCe code expire dans 10 minutes et ne peut être utilisé qu'une seule fois. "
                + "Ne le communiquez à personne.\n";
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}
