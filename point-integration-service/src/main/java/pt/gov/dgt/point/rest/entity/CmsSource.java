package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.config.AesAttributeConverter;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * JPA entity representing a CMS source connection (e.g. a Drupal instance).
 */
@Entity
@Table(name = "cms_source")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CmsSource {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    @Builder.Default
    private CmsSourceType type = CmsSourceType.DRUPAL_JSONAPI;

    @Column(name = "base_url", nullable = false)
    private String baseUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_type", nullable = false, length = 20)
    @Builder.Default
    private AuthType authType = AuthType.NONE;

    @Convert(converter = AesAttributeConverter.class)
    @Column(name = "auth_username")
    private String authUsername;

    @Convert(converter = AesAttributeConverter.class)
    @Column(name = "auth_password")
    private String authPassword;

    @Column(nullable = false)
    @Builder.Default
    private Boolean enabled = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public enum CmsSourceType {
        DRUPAL_JSONAPI
    }

    public enum AuthType {
        NONE, BASIC, BEARER
    }
}

