package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * JPA entity representing a CMS content slot — a reusable content area
 * whose behaviour is driven by configuration (field mapping, sort, cache TTL, etc.).
 */
@Entity
@Table(name = "cms_slot")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CmsSlot {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "slot_id", nullable = false, unique = true)
    private String slotId;

    @Column(nullable = false)
    private String label;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "source_id", nullable = false)
    private CmsSource source;

    @Column(name = "content_type", nullable = false)
    private String contentType;

    /**
     * JSON mapping of normalised field names to CMS attribute paths.
     * Structure: { "outputField": { "source": "attributes.field_name", "type": "text" } }
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "field_mapping", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> fieldMapping;

    @Column(name = "sort_param")
    private String sortParam;

    @Column(name = "filter_published", nullable = false)
    @Builder.Default
    private Boolean filterPublished = true;

    @Column(name = "cache_ttl_seconds", nullable = false)
    @Builder.Default
    private Integer cacheTtlSeconds = 300;

    /** When set, overrides the {@code size} parameter from the API request. */
    @Column(name = "default_size")
    private Integer defaultSize;

    @Column(name = "renderer_hint")
    private String rendererHint;

    /**
     * Controls how {@code filter[langcode]} is sent to the CMS source.
     * <ul>
     *   <li>{@code null} / {@code "passthrough"} — use the {@code lang} parameter from the API request</li>
     *   <li>{@code "none"} — omit the langcode filter entirely (language-neutral / {@code und} content)</li>
     *   <li>any other value (e.g. {@code "pt"}, {@code "en"}) — always use that fixed langcode</li>
     * </ul>
     */
    @Column(name = "langcode_strategy")
    private String langcodeStrategy;

    @Column(nullable = false)
    @Builder.Default
    private Boolean enabled = true;

    /**
     * Post-mapping exclusion rules evaluated against mapped output fields.
     * An item matching ANY rule is excluded from the response.
     * <p>
     * Rule schema: {@code { "field": "<mappedFieldName>", "operator": "eq|contains|starts_with", "value": "<string>" }}
     * <ul>
     *   <li>All operators are case-insensitive.</li>
     *   <li>Field values are URL-decoded before comparison (so percent-encoded
     *       characters like {@code %C3%A7} match their clear-text equivalents).</li>
     * </ul>
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "exclude_filters", nullable = false, columnDefinition = "jsonb")
    @Builder.Default
    private List<Map<String, Object>> excludeFilters = List.of();

    /**
     * Arbitrary JSON:API query parameters applied server-side when fetching content.
     * Each entry is added as a query parameter via {@code UriComponentsBuilder.queryParam(key, value)}.
     * <p>
     * Example: {@code { "filter[field_tema.name]": "Paisagem" }}
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "query_filters", nullable = false, columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, String> queryFilters = new HashMap<>();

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
}

