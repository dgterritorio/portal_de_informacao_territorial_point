package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * AlertNotification entity for tracking sent notifications.
 * Records all notifications sent for alerts.
 */
@Entity
@Table(name = "alert_notifications", indexes = {
    @Index(name = "idx_alert_notification_alert_id", columnList = "alert_id"),
    @Index(name = "idx_alert_notification_user_id", columnList = "user_id"),
    @Index(name = "idx_alert_notification_status", columnList = "status"),
    @Index(name = "idx_alert_notification_sent_at", columnList = "sent_at DESC")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertNotification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Reference to the alert that triggered this notification
     */
    @Column(name = "alert_id", nullable = false)
    private Long alertId;

    /**
     * Keycloak internal UUID of the recipient (JWT sub claim). Immutable.
     */
    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    /**
     * Notification channel used
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationChannel channel;

    /**
     * Notification subject/title
     */
    @Column(nullable = false, length = 500)
    private String subject;

    /**
     * Notification content/body
     */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    /**
     * Recipient address (email, phone, etc.)
     */
    @Column(name = "recipient_address", length = 200)
    private String recipientAddress;

    /**
     * Notification status
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private NotificationStatus status = NotificationStatus.PENDING;

    /**
     * Error message if notification failed
     */
    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    /**
     * External provider message ID (SendGrid, SPNE, etc.)
     */
    @Column(name = "provider_message_id", length = 200)
    private String providerMessageId;

    /**
     * Timestamp when notification was sent
     */
    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    /**
     * Timestamp when notification was created
     */
    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Number of retry attempts
     */
    @Column(name = "retry_count")
    @Builder.Default
    private Integer retryCount = 0;

    /**
     * Timestamp of last retry attempt
     */
    @Column(name = "last_retry_at")
    private LocalDateTime lastRetryAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    /**
     * Notification channel enumeration
     */
    public enum NotificationChannel {
        /**
         * Email notification via SendGrid
         */
        EMAIL,

        /**
         * Notification via Serviço Público de Notificações Eletrónicas
         */
        SPNE,

        /**
         * SMS notification via AP Gateway
         */
        SMS,

        /**
         * In-app notification
         */
        IN_APP
    }

    /**
     * Notification status enumeration
     */
    public enum NotificationStatus {
        /**
         * Notification is pending to be sent
         */
        PENDING,

        /**
         * Notification was sent successfully
         */
        SENT,

        /**
         * Notification failed to send
         */
        FAILED,

        /**
         * Notification is being retried
         */
        RETRYING
    }
}

