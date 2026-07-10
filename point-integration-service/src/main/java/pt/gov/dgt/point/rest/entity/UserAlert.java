package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * UserAlert entity for managing user notification alerts.
 * Supports alerts for data service updates and new publications in selected themes.
 */
@Entity
@Table(name = "user_alerts", indexes = {
    @Index(name = "idx_user_alert_user_id", columnList = "user_id"),
    @Index(name = "idx_user_alert_active", columnList = "is_active"),
    @Index(name = "idx_user_alert_type", columnList = "alert_type")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Keycloak internal user UUID (JWT sub claim). Immutable — never changes
     * regardless of username or email updates.
     */
    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    /**
     * Type of alert
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "alert_type", nullable = false, length = 50)
    private AlertType alertType;

    /**
     * Alert name/title
     */
    @Column(nullable = false, length = 200)
    private String name;

    /**
     * Alert description
     */
    @Column(columnDefinition = "TEXT")
    private String description;

    /**
     * For DATA_SERVICE_UPDATE: ID or name of the data service to monitor
     */
    @Column(name = "data_service_id", length = 200)
    private String dataServiceId;

    /**
     * For THEME_PUBLICATION: Theme/category to monitor (free-text, no longer an enum)
     */
    @Column(name = "theme_category", length = 50)
    private String themeCategory;

    /**
     * Notification channels (comma-separated: EMAIL,SPNE,SMS)
     */
    @Column(name = "notification_channels", nullable = false, length = 100)
    @Builder.Default
    private String notificationChannels = "EMAIL";

    /**
     * Email address for notifications (if different from user profile)
     */
    @Column(name = "notification_email", length = 200)
    private String notificationEmail;

    /**
     * Phone number for SMS notifications
     */
    @Column(name = "notification_phone", length = 20)
    private String notificationPhone;

    /**
     * Whether this alert is active
     */
    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    /**
     * Frequency of notifications (IMMEDIATE, DAILY, WEEKLY)
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "notification_frequency", nullable = false, length = 20)
    @Builder.Default
    private NotificationFrequency notificationFrequency = NotificationFrequency.IMMEDIATE;

    /**
     * Last time this alert was triggered
     */
    @Column(name = "last_triggered_at")
    private LocalDateTime lastTriggeredAt;

    /**
     * Number of times this alert has been triggered
     */
    @Column(name = "trigger_count")
    @Builder.Default
    private Integer triggerCount = 0;

    /**
     * Timestamp when the alert was created
     */
    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Timestamp when the alert was last updated
     */
    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (updatedAt == null) {
            updatedAt = LocalDateTime.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /**
     * ISO topic category for RNDG subscriptions (e.g. "planningCadastre")
     */
    @Column(name = "topic_cat", length = 100)
    private String topicCat;

    /**
     * INSPIRE theme URI for RNDG subscriptions (e.g. "http://inspire.ec.europa.eu/theme/lu")
     */
    @Column(name = "inspire_theme_uri", length = 200)
    private String inspireThemeUri;

    /**
     * For RNDG_CATALOG_UPDATE subscriptions: GeoNetwork UUID of the specific catalog record to watch.
     * When set, topicCat and inspireThemeUri are ignored — only this exact record triggers the alert.
     */
    @Column(name = "rndg_entry_uuid", length = 200)
    private String rndgEntryUuid;

    /**
     * Alert type enumeration
     */
    public enum AlertType {
        /**
         * Alert for updates to a specific data service
         */
        DATA_SERVICE_UPDATE,

        /**
         * Alert for new publications in a theme/category
         */
        THEME_PUBLICATION,

        /**
         * Alert for RNDG catalog updates (by topic category and/or INSPIRE theme)
         */
        RNDG_CATALOG_UPDATE
    }

    /**
     * Notification frequency enumeration
     */
    public enum NotificationFrequency {
        /**
         * Send notification immediately when event occurs
         */
        IMMEDIATE,

        /**
         * Send daily digest
         */
        DAILY,

        /**
         * Send weekly digest
         */
        WEEKLY
    }
}

