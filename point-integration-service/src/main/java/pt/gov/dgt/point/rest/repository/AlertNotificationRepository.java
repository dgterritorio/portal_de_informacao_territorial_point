package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.AlertNotification;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for AlertNotification entity operations.
 * Provides database access for notification tracking.
 */
@Repository
public interface AlertNotificationRepository extends JpaRepository<AlertNotification, Long> {

    /**
     * Find all notifications for a specific alert.
     *
     * @param alertId the alert ID
     * @param pageable pagination information
     * @return page of notifications
     */
    Page<AlertNotification> findByAlertId(Long alertId, Pageable pageable);

    /**
     * Find all notifications for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     * @param pageable pagination information
     * @return page of notifications
     */
    Page<AlertNotification> findByUserId(String userId, Pageable pageable);

    /**
     * Find all notifications by status.
     *
     * @param status the notification status
     * @param pageable pagination information
     * @return page of notifications
     */
    Page<AlertNotification> findByStatus(AlertNotification.NotificationStatus status, Pageable pageable);

    /**
     * Find all pending notifications.
     *
     * @return list of pending notifications
     */
    List<AlertNotification> findByStatus(AlertNotification.NotificationStatus status);

    /**
     * Find all failed notifications that can be retried.
     *
     * @param maxRetries maximum number of retries
     * @return list of failed notifications
     */
    @Query("""
        SELECT n FROM AlertNotification n
        WHERE n.status = 'FAILED'
        AND n.retryCount < :maxRetries
        ORDER BY n.createdAt ASC
        """)
    List<AlertNotification> findFailedNotificationsForRetry(@Param("maxRetries") int maxRetries);

    /**
     * Count notifications for a specific alert.
     *
     * @param alertId the alert ID
     * @return count of notifications
     */
    long countByAlertId(Long alertId);

    /**
     * Count notifications by status for a specific alert.
     *
     * @param alertId the alert ID
     * @param status the notification status
     * @return count of notifications
     */
    long countByAlertIdAndStatus(Long alertId, AlertNotification.NotificationStatus status);

    /**
     * Find recent notifications for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     * @param since timestamp to filter from
     * @param pageable pagination information
     * @return page of recent notifications
     */
    @Query("""
        SELECT n FROM AlertNotification n
        WHERE n.userId = :userId
        AND n.sentAt >= :since
        ORDER BY n.sentAt DESC
        """)
    Page<AlertNotification> findRecentNotifications(
        @Param("userId") String userId,
        @Param("since") LocalDateTime since,
        Pageable pageable
    );

    /**
     * Delete all notifications for a specific alert.
     *
     * @param alertId the alert ID
     */
    void deleteByAlertId(Long alertId);

    /**
     * Delete all notifications for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     */
    void deleteByUserId(String userId);
}

