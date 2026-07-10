package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

/**
 * JPA entity for one append-only version of a namespace's i18n overrides.
 * <p>
 * {@code contentJson} is a bilingual document shaped like
 * {@code {"pt": {...subtree...}, "en": {...subtree...}}}, holding only the
 * keys that were overridden for that namespace. The current override for a
 * namespace is its most recent row (highest {@code id}); restoring copies an
 * older row's content into a brand-new row via {@code restoredFromId}.
 */
@Entity
@Table(name = "translation_override_version")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TranslationOverrideVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 100, nullable = false)
    private String namespace;

    @Column(name = "content_json", columnDefinition = "jsonb", nullable = false)
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> contentJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "created_by", nullable = false)
    private String createdBy;

    @Column(name = "restored_from_id")
    private Long restoredFromId;

    @PrePersist
    void onCreate() {
        createdAt = OffsetDateTime.now();
    }
}
