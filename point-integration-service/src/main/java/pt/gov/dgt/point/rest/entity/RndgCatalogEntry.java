package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Entity representing a metadata record from the SNIG/RNDG GeoNetwork catalog.
 */
@Entity
@Table(name = "rndg_catalog_entries", indexes = {
    @Index(name = "idx_rndg_uuid", columnList = "uuid"),
    @Index(name = "idx_rndg_change_date", columnList = "change_date"),
    @Index(name = "idx_rndg_first_seen", columnList = "first_seen_at")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RndgCatalogEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 200)
    private String uuid;

    @Column(name = "geonetwork_id", nullable = false)
    private Integer geonetworkId;

    @Column(name = "schema_id", length = 100)
    private String schemaId;

    @Column(name = "create_date")
    private LocalDate createDate;

    @Column(name = "change_date", nullable = false)
    private LocalDate changeDate;

    @Column(length = 200)
    private String source;

    /** Comma-separated ISO topic category codes (e.g. "environment,inlandWaters") */
    @Column(name = "topic_cats", columnDefinition = "TEXT")
    private String topicCats;

    /** Comma-separated INSPIRE theme URIs */
    @Column(name = "inspire_theme_uris", columnDefinition = "TEXT")
    private String inspireThemeUris;

    @Column(name = "org_name", length = 500)
    private String orgName;

    /**
     * Dataset reference date (the date the data itself refers to),
     * from the "referenceDate" field in the GeoNetwork fast=index response.
     * Distinct from changeDate, which is when the metadata record was last modified.
     */
    @Column(name = "reference_date")
    private LocalDate referenceDate;

    /** Direct link to this record on the SNIG catalog portal */
    @Column(name = "snig_url", length = 500)
    private String snigUrl;

    /** WMS GetCapabilities URL extracted from RNDG link field (OGC:WMS protocol) */
    @Column(name = "wms_url", columnDefinition = "TEXT")
    private String wmsUrl;

    /** Record title as returned by the SNIG/GeoNetwork catalog */
    @Column(name = "title", columnDefinition = "TEXT")
    private String title;

    /** Default abstract/description as returned by the SNIG/GeoNetwork catalog */
    @Column(name = "default_abstract", columnDefinition = "TEXT")
    private String defaultAbstract;

    @Column(name = "first_seen_at", nullable = false)
    @Builder.Default
    private LocalDateTime firstSeenAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (firstSeenAt == null) firstSeenAt = LocalDateTime.now();
        if (updatedAt == null) updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}

