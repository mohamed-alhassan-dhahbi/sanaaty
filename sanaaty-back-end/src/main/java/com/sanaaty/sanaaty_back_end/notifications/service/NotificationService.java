package com.sanaaty.sanaaty_back_end.notifications.service;

import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.notifications.dto.response.NotificationPageResponse;
import com.sanaaty.sanaaty_back_end.notifications.dto.response.NotificationResponse;
import com.sanaaty.sanaaty_back_end.notifications.dto.response.UnreadCountResponse;
import com.sanaaty.sanaaty_back_end.notifications.entity.Notification;
import com.sanaaty.sanaaty_back_end.notifications.enums.NotificationType;
import com.sanaaty.sanaaty_back_end.notifications.repository.NotificationRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.entity.User;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class NotificationService {

    public static final int MAX_PAGE_SIZE = 100;
    private static final Logger LOGGER = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final CustomerRepository customerRepository;
    private final ArtisanRepository artisanRepository;
    private final AdminRepository adminRepository;
    private final JavaMailSender mailSender;
    private final String fromAddress;

    public NotificationService(
            NotificationRepository notificationRepository,
            CustomerRepository customerRepository,
            ArtisanRepository artisanRepository,
            AdminRepository adminRepository,
            JavaMailSender mailSender,
            @Value("${app.mail.from:noreply@localhost}") String fromAddress) {
        this.notificationRepository = notificationRepository;
        this.customerRepository = customerRepository;
        this.artisanRepository = artisanRepository;
        this.adminRepository = adminRepository;
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
    }

    @Transactional
    public void notifyCustomer(
            Customer customer,
            NotificationType type,
            String title,
            String message,
            String referenceType,
            UUID referenceId) {
        if (customer == null) return;
        createAndDeliver(AccountType.CUSTOMER, customer, type, title, message, referenceType, referenceId);
    }

    @Transactional
    public void notifyArtisan(
            Artisan artisan,
            NotificationType type,
            String title,
            String message,
            String referenceType,
            UUID referenceId) {
        if (artisan == null) return;
        createAndDeliver(AccountType.ARTISAN, artisan, type, title, message, referenceType, referenceId);
    }

    @Transactional
    public void notifyAllAdmins(
            NotificationType type,
            String title,
            String message,
            String referenceType,
            UUID referenceId) {
        List<Admin> admins = adminRepository.findAll();
        for (Admin admin : admins) {
            if (admin.getStatus() == UserStatus.ACTIVE) {
                createAndDeliver(AccountType.ADMIN, admin, type, title, message, referenceType, referenceId);
            }
        }
    }

    @Transactional(readOnly = true)
    public NotificationPageResponse getMyNotifications(
            Authentication authentication,
            int page,
            int size) {
        Recipient recipient = resolveRecipient(authentication);
        PageRequest pageRequest = pageable(page, size);
        Page<NotificationResponse> results = notificationRepository
                .findAllByRecipientTypeAndRecipientIdOrderByCreatedAtDescIdDesc(
                        recipient.type(),
                        recipient.id(),
                        pageRequest)
                .map(NotificationResponse::from);
        long unreadCount = notificationRepository
                .countByRecipientTypeAndRecipientIdAndReadFalse(recipient.type(), recipient.id());
        return NotificationPageResponse.from(results, unreadCount);
    }

    @Transactional(readOnly = true)
    public UnreadCountResponse getUnreadCount(Authentication authentication) {
        Recipient recipient = resolveRecipient(authentication);
        long count = notificationRepository
                .countByRecipientTypeAndRecipientIdAndReadFalse(recipient.type(), recipient.id());
        return new UnreadCountResponse(count);
    }

    @Transactional
    public NotificationResponse markAsRead(Authentication authentication, UUID id) {
        Recipient recipient = resolveRecipient(authentication);
        Notification notification = notificationRepository
                .findByIdAndRecipientTypeAndRecipientId(id, recipient.type(), recipient.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification introuvable."));
        if (!notification.isRead()) {
            notification.setRead(true);
            notification.setReadAt(Instant.now());
            notificationRepository.save(notification);
        }
        return NotificationResponse.from(notification);
    }

    @Transactional
    public UnreadCountResponse markAllAsRead(Authentication authentication) {
        Recipient recipient = resolveRecipient(authentication);
        notificationRepository.markAllAsRead(recipient.type(), recipient.id(), Instant.now());
        return new UnreadCountResponse(0);
    }

    private void createAndDeliver(
            AccountType recipientType,
            User recipient,
            NotificationType type,
            String title,
            String message,
            String referenceType,
            UUID referenceId) {
        Notification notification = new Notification();
        notification.setRecipientType(recipientType);
        notification.setRecipientId(recipient.getId());
        notification.setType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setReferenceType(referenceType);
        notification.setReferenceId(referenceId);
        notificationRepository.save(notification);

        sendEmailIfVerified(recipient, title, message);
    }

    private void sendEmailIfVerified(User recipient, String title, String body) {
        String email = recipient.getEmail();
        if (!recipient.isEmailVerified() || email == null || email.isBlank()) {
            return;
        }
        try {
            SimpleMailMessage mail = new SimpleMailMessage();
            mail.setFrom(fromAddress);
            mail.setTo(email);
            mail.setSubject("[Sana3ty] " + title);
            mail.setText(body + "\n\nConnectez-vous à votre espace Sana3ty pour consulter les détails.");
            mailSender.send(mail);
        } catch (MailException exception) {
            LOGGER.warn("Notification email delivery skipped/failed ({})",
                    exception.getClass().getSimpleName());
        }
    }

    private PageRequest pageable(int page, int size) {
        if (page < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Page must be zero or greater.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }
        return PageRequest.of(page, size);
    }

    private Recipient resolveRecipient(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        AccountType accountType = resolveAccountType(authentication);
        String identifier = authentication.getName();
        return switch (accountType) {
            case CUSTOMER -> customerRepository.findByIdentifier(identifier)
                    .map(c -> new Recipient(AccountType.CUSTOMER, c.getId()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            case ARTISAN -> artisanRepository.findByIdentifier(identifier)
                    .map(a -> new Recipient(AccountType.ARTISAN, a.getId()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
            case ADMIN -> adminRepository.findByIdentifier(identifier)
                    .map(a -> new Recipient(AccountType.ADMIN, a.getId()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        };
    }

    private AccountType resolveAccountType(Authentication authentication) {
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            String name = authority.getAuthority();
            if ("ROLE_ADMIN".equals(name)) return AccountType.ADMIN;
            if ("ROLE_ARTISAN".equals(name)) return AccountType.ARTISAN;
            if ("ROLE_CUSTOMER".equals(name)) return AccountType.CUSTOMER;
        }
        throw new AccessDeniedException("No supported account role is associated with this session.");
    }

    private record Recipient(AccountType type, UUID id) {}
}
