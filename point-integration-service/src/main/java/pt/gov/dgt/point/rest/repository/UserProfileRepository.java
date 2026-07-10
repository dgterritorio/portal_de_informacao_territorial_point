package pt.gov.dgt.point.rest.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.UserProfile;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for UserProfile entity operations.
 * Provides database access for user preferences and settings.
 */
@Repository
public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    /**
     * Find user profile by Keycloak internal user UUID (sub claim).
     *
     * @param userId the Keycloak internal user UUID
     * @return optional user profile
     */
    Optional<UserProfile> findByUserId(String userId);

    /**
     * Check if a user profile exists for a given Keycloak internal user UUID.
     *
     * @param userId the Keycloak internal user UUID
     * @return true if profile exists, false otherwise
     */
    boolean existsByUserId(String userId);

    /**
     * Fetch profiles for multiple users in a single query.
     * Used for batch language preference loading to avoid N+1 queries when
     * processing a page of alerts.
     *
     * @param userIds the Keycloak internal user UUIDs
     * @return profiles found (missing users are simply absent from the list)
     */
    List<UserProfile> findByUserIdIn(Collection<String> userIds);
}

