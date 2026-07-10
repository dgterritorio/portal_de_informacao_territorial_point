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
 * JPA entity storing editable page content as a JSONB document.
 * <p>
 * Each row represents one page (e.g., ajuda). The {@code contentJson} column
 * stores a bilingual JSON object where every text value is a {@code { "pt": …, "en": … }}
 * map. The calling client selects the appropriate locale at render time.
 */
@Entity
@Table(name = "help_page")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HelpPage {

    @Id
    @Column(length = 50)
    private String slug;

    @Column(name = "content_json", columnDefinition = "jsonb", nullable = false)
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> contentJson;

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
