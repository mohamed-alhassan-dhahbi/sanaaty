package com.sanaaty.sanaaty_back_end.notifications.repository;

import com.sanaaty.sanaaty_back_end.auth.enums.AccountType;
import com.sanaaty.sanaaty_back_end.notifications.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    Page<Notification> findAllByRecipientTypeAndRecipientIdOrderByCreatedAtDescIdDesc(
            AccountType recipientType,
            UUID recipientId,
            Pageable pageable);

    long countByRecipientTypeAndRecipientIdAndReadFalse(
            AccountType recipientType,
            UUID recipientId);

    Optional<Notification> findByIdAndRecipientTypeAndRecipientId(
            UUID id,
            AccountType recipientType,
            UUID recipientId);

    @Modifying
    @Query("""
            update Notification n
            set n.read = true, n.readAt = :readAt
            where n.recipientType = :recipientType
              and n.recipientId = :recipientId
              and n.read = false
            """)
    int markAllAsRead(
            @Param("recipientType") AccountType recipientType,
            @Param("recipientId") UUID recipientId,
            @Param("readAt") Instant readAt);
}
