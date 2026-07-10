package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * UserProfile entity for storing user preferences and settings.
 * Stores preferences for authenticated frontend users (Keycloak).
 */
@Entity
@Table(name = "user_profiles", indexes = {
    @Index(name = "idx_user_profile_user_id", columnList = "user_id", unique = true)
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Keycloak internal user UUID (JWT sub claim). Immutable — used as the stable
     * foreign reference regardless of username or email updates.
     */
    @Column(name = "user_id", nullable = false, unique = true, length = 36)
    private String userId;

    /**
     * Preferred language (locale code: 'pt', 'en', etc.)
     */
    @Column(name = "preferred_language", length = 10)
    @Builder.Default
    private String preferredLanguage = "pt";

    /**
     * JSON string storing observatorio dashboard configuration
     * (selected indicators, active tab, etc.)
     */
    @Column(name = "dashboard_config", columnDefinition = "TEXT")
    private String dashboardConfig;

    /**
     * Timestamp when the profile was created
     */
    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Timestamp when the profile was last updated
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
}

