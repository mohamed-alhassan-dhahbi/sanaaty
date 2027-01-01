package com.sanaaty.sanaaty_back_end.notifications.service;

import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.notifications.dto.response.NotificationResponse;
import com.sanaaty.sanaaty_back_end.notifications.entity.Notification;
import com.sanaaty.sanaaty_back_end.notifications.enums.NotificationType;
import com.sanaaty.sanaaty_back_end.notifications.repository.NotificationRepository;
import com.sanaaty.sanaaty_back_end.users.entity.Admin;
import com.sanaaty.sanaaty_back_end.users.entity.Artisan;
import com.sanaaty.sanaaty_back_end.users.entity.Customer;
import com.sanaaty.sanaaty_back_end.users.enums.UserStatus;
import com.sanaaty.sanaaty_back_end.users.repository.AdminRepository;
import com.sanaaty.sanaaty_back_end.users.repository.ArtisanRepository;
import com.sanaaty.sanaaty_back_end.users.repository.CustomerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private CustomerRepository customerRepository;
    @Mock
    private ArtisanRepository artisanRepository;
    @Mock
    private AdminRepository adminRepository;
    @Mock
    private JavaMailSender mailSender;

    private NotificationService notificationService;

    @BeforeEach
    void setUp() {
        notificationService = new NotificationService(
                notificationRepository,
                customerRepository,
                artisanRepository,
                adminRepository,
                mailSender,
                "noreply@sanaaty.tn"
        );
    }

    @Test
    void notifyArtisanPersistsNotificationAndSendsEmailWhenVerified() {
        Artisan artisan = new Artisan();
        artisan.setId(UUID.randomUUID());
        artisan.setEmail("artisan@sanaaty.tn");
        artisan.setEmailVerified(true);

        UUID requestId = UUID.randomUUID();
        notificationService.notifyArtisan(
                artisan,
                NotificationType.NEW_SERVICE_REQUEST,
                "Nouvelle demande",
                "Vous avez reçu une demande.",
                "SERVICE_REQUEST",
                requestId
        );

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        assertThat(captor.getValue().getRecipientType()).isEqualTo(AccountType.ARTISAN);
        assertThat(captor.getValue().getRecipientId()).isEqualTo(artisan.getId());
        assertThat(captor.getValue().getReferenceId()).isEqualTo(requestId);
        verify(mailSender).send(any(SimpleMailMessage.class));
    }

    @Test
    void notifyCustomerSkipsEmailWhenPhoneOnly() {
        Customer customer = new Customer();
        customer.setId(UUID.randomUUID());
        customer.setEmail(null);
        customer.setEmailVerified(true);

        notificationService.notifyCustomer(
                customer,
                NotificationType.SERVICE_REQUEST_STATUS_CHANGED,
                "Demande acceptée",
                "Votre demande a été acceptée.",
                "SERVICE_REQUEST",
                UUID.randomUUID()
        );

        verify(notificationRepository).save(any(Notification.class));
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void notifyArtisanSwallowsMailException() {
        Artisan artisan = new Artisan();
        artisan.setId(UUID.randomUUID());
        artisan.setEmail("artisan@sanaaty.tn");
        artisan.setEmailVerified(true);

        doThrow(new MailSendException("SMTP down")).when(mailSender).send(any(SimpleMailMessage.class));

        notificationService.notifyArtisan(
                artisan,
                NotificationType.NEW_SERVICE_REQUEST,
                "Nouvelle demande",
                "Message",
                "SERVICE_REQUEST",
                UUID.randomUUID()
        );

        verify(notificationRepository).save(any(Notification.class));
    }

    @Test
    void notifyAllAdminsNotifiesOnlyActiveAdmins() {
        Admin activeAdmin = new Admin();
        activeAdmin.setId(UUID.randomUUID());
        activeAdmin.setStatus(UserStatus.ACTIVE);
        activeAdmin.setEmailVerified(false);

        Admin inactiveAdmin = new Admin();
        inactiveAdmin.setId(UUID.randomUUID());
        inactiveAdmin.setStatus(UserStatus.INACTIVE);

        when(adminRepository.findAll()).thenReturn(List.of(activeAdmin, inactiveAdmin));

        notificationService.notifyAllAdmins(
                NotificationType.ADMIN_NEW_REPORT,
                "Nouveau signalement",
                "Détails",
                "REPORT",
                UUID.randomUUID()
        );

        verify(notificationRepository, times(1)).save(any(Notification.class));
    }

    @Test
    void markAsReadUpdatesUnreadNotification() {
        UUID customerId = UUID.randomUUID();
        UUID notifId = UUID.randomUUID();

        Customer customer = new Customer();
        customer.setId(customerId);
        customer.setPhone("12345678");

        Notification notification = new Notification();
        notification.setId(notifId);
        notification.setRecipientType(AccountType.CUSTOMER);
        notification.setRecipientId(customerId);
        notification.setType(NotificationType.SERVICE_REQUEST_STATUS_CHANGED);
        notification.setTitle("Demande acceptée");
        notification.setMessage("Votre demande a été acceptée.");
        notification.setRead(false);

        when(customerRepository.findByIdentifier("12345678")).thenReturn(Optional.of(customer));
        when(notificationRepository.findByIdAndRecipientTypeAndRecipientId(
                notifId, AccountType.CUSTOMER, customerId)).thenReturn(Optional.of(notification));

        var auth = new UsernamePasswordAuthenticationToken(
                "12345678",
                "pw",
                List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER"))
        );

        NotificationResponse response = notificationService.markAsRead(auth, notifId);
        assertThat(response.read()).isTrue();
        assertThat(response.readAt()).isNotNull();
        verify(notificationRepository).save(notification);
    }
}
