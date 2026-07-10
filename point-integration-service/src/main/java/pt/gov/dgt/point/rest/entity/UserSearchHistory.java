package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * UserSearchHistory entity for tracking authenticated user search queries.
 * Stores search history for logged-in users to display in their profile.
 */
@Entity
@Table(name = "user_search_history", indexes = {
    @Index(name = "idx_user_search_history_user_id", columnList = "user_id"),
    @Index(name = "idx_user_search_history_user_id_timestamp", columnList = "user_id,timestamp")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSearchHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Keycloak internal user UUID (JWT sub claim). Immutable.
     */
    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    /**
     * Search query text
     */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String query;

    /**
     * Number of results returned for this search
     */
    @Column(name = "result_count")
    private Integer resultCount;

    /**
     * Timestamp when the search was performed
     */
    @Column(nullable = false)
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (timestamp == null) {
            timestamp = LocalDateTime.now();
        }
    }
}

