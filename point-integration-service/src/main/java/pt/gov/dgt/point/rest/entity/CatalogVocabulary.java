package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * JPA entity for the {@code catalog_vocabularies} table.
 * <p>
 * Stores controlled vocabulary terms for catalog resource classification fields.
 * Each row represents a single vocabulary value with i18n labels in Portuguese
 * and English. The {@code vocabularyType} discriminates which classification
 * field the value belongs to (e.g., TIPO_CONTEUDO, AMBITO_TERRITORIAL, TEMAS,
 * SISTEMAS_FONTE, PUBLICOS_ALVO).
 * <p>
 * Replaces the former static {@code CatalogVocabulary} constants class.
 * All vocabulary values are now managed via Flyway seed migrations and can be
 * queried at runtime through {@link pt.gov.dgt.point.rest.repository.CatalogVocabularyRepository}.
 *
 * @see pt.gov.dgt.point.rest.repository.CatalogVocabularyRepository
 * @see CatalogResource
 */
@Entity
@Table(name = "catalog_vocabularies", uniqueConstraints = {
    @UniqueConstraint(name = "uq_catalog_vocab_type_value", columnNames = {"vocabulary_type", "value"})
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CatalogVocabulary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * The vocabulary category discriminator.
     * Valid values: TIPO_CONTEUDO, AMBITO_TERRITORIAL, TEMAS, SISTEMAS_FONTE, PUBLICOS_ALVO.
     */
    @Column(name = "vocabulary_type", length = 50, nullable = false)
    private String vocabularyType;

    /**
     * The internal value stored in catalog_resources columns (e.g., "PLATAFORMA", "NACIONAL").
     */
    @Column(name = "value", length = 255, nullable = false)
    private String value;

    /**
     * Human-readable label in Portuguese (e.g., "Plataforma", "Nacional").
     */
    @Column(name = "label_pt", length = 255, nullable = false)
    private String labelPt;

    /**
     * Human-readable label in English (e.g., "Platform", "National").
     */
    @Column(name = "label_en", length = 255, nullable = false)
    private String labelEn;

    /**
     * Display order for UI rendering (lower values appear first).
     */
    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (updatedAt == null) updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
