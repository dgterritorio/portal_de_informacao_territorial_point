package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.AuditLog;

import java.time.LocalDateTime;

/**
 * Repository for AuditLog entity operations.
 * Provides database access for audit trail and compliance tracking.
 *
 * Note: User management is now handled by Keycloak.
 * Audit logs reference users by username (String) instead of User entity.
 */
@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    /**
     * Find audit logs within a date range.
     *
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @param pageable pagination information
     * @return page of audit logs
     */
    Page<AuditLog> findByTimestampBetween(LocalDateTime startDate, LocalDateTime endDate, Pageable pageable);

    /**
     * Find audit logs for a specific username.
     *
     * @param username the Keycloak username
     * @param pageable pagination information
     * @return page of audit logs
     */
    Page<AuditLog> findByUsername(String username, Pageable pageable);

    /**
     * Find audit logs for a specific username within a date range.
     *
     * @param username the Keycloak username
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @param pageable pagination information
     * @return page of audit logs
     */
    Page<AuditLog> findByUsernameAndTimestampBetween(
        String username,
        LocalDateTime startDate,
        LocalDateTime endDate,
        Pageable pageable
    );

    /**
     * Find audit logs for a specific action.
     *
     * @param action the action type
     * @param pageable pagination information
     * @return page of audit logs
     */
    Page<AuditLog> findByAction(String action, Pageable pageable);

    /**
     * Find audit logs for a specific action within a date range.
     *
     * @param action the action type
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @param pageable pagination information
     * @return page of audit logs
     */
    Page<AuditLog> findByActionAndTimestampBetween(
        String action,
        LocalDateTime startDate,
        LocalDateTime endDate,
        Pageable pageable
    );
}

