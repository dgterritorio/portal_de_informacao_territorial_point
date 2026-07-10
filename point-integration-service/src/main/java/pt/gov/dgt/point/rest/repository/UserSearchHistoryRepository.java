package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.UserSearchHistory;

import java.util.List;

/**
 * Repository for UserSearchHistory entity operations.
 * Provides database access for user search history tracking.
 */
@Repository
public interface UserSearchHistoryRepository extends JpaRepository<UserSearchHistory, Long> {

    /**
     * Find search history for a specific user, ordered by timestamp descending.
     *
     * @param userId the Keycloak internal user UUID
     * @param pageable pagination information (use PageRequest.of(0, 10) for top 10)
     * @return list of search history entries
     */
    List<UserSearchHistory> findByUserIdOrderByTimestampDesc(String userId, Pageable pageable);

    /**
     * Count total searches for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     * @return total number of searches
     */
    long countByUserId(String userId);

    /**
     * Delete all search history for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     */
    void deleteByUserId(String userId);
}

