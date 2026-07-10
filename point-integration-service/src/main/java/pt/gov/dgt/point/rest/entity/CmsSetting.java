package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * JPA entity representing a global CMS setting — a key-value-locale triple
 * for configuration values like the content dropdown label.
 */
@Entity
@Table(name = "cms_setting", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"setting_key", "locale"})
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CmsSetting {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "setting_key", nullable = false, length = 64)
    private String key;

    @Column(nullable = false, length = 10)
    private String locale;

    @Column(columnDefinition = "TEXT")
    private String value;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = OffsetDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }
}
