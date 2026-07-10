package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * JPA entity representing a CMS page — a named URL slug that maps to a CMS slot
 * and optionally appears in the public header navigation.
 */
@Entity
@Table(name = "cms_page")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CmsPage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(name = "page_title", nullable = false)
    private String pageTitle;

    @Column(name = "slot_id", nullable = false)
    private String slotId;

    @Column(name = "item_id")
    private String itemId;

    @Column(name = "source_url")
    private String sourceUrl;

    @Column(name = "nav_label")
    private String navLabel;

    @Column(name = "nav_order", nullable = false)
    @Builder.Default
    private Integer navOrder = 0;

    @Column(name = "nav_enabled", nullable = false)
    @Builder.Default
    private Boolean navEnabled = false;

    @Column(nullable = false)
    @Builder.Default
    private Boolean enabled = true;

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
