package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.UserAlert;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Repository for UserAlert entity operations.
 * Provides database access for user alert management.
 */
@Repository
public interface UserAlertRepository extends JpaRepository<UserAlert, Long> {

    /**
     * Find all alerts for a specific user.
     *
     * @param userId the Keycloak internal user UUID (sub claim)
     * @param pageable pagination information
     * @return page of user alerts
     */
    Page<UserAlert> findByUserId(String userId, Pageable pageable);

    /**
     * Find all active alerts for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     * @param pageable pagination information
     * @return page of active user alerts
     */
    Page<UserAlert> findByUserIdAndIsActiveTrue(String userId, Pageable pageable);

    /**
     * Find alert by ID and user UUID (for authorization).
     *
     * @param id the alert ID
     * @param userId the Keycloak internal user UUID
     * @return optional user alert
     */
    Optional<UserAlert> findByIdAndUserId(Long id, String userId);

    /**
     * Find all active alerts by type.
     *
     * @param alertType the alert type
     * @return list of active alerts
     */
    List<UserAlert> findByAlertTypeAndIsActiveTrue(UserAlert.AlertType alertType);

    /**
     * Find all active alerts for a specific data service.
     *
     * @param dataServiceId the data service ID
     * @return list of active alerts
     */
    List<UserAlert> findByDataServiceIdAndIsActiveTrue(String dataServiceId);

    /**
     * Find all active alerts for a specific theme category.
     *
     * @param themeCategory the theme category
     * @return list of active alerts
     */
    List<UserAlert> findByThemeCategoryAndIsActiveTrue(String themeCategory);

    /**
     * Find all active alerts with immediate notification frequency.
     *
     * @return list of active immediate alerts
     */
    List<UserAlert> findByIsActiveTrueAndNotificationFrequency(UserAlert.NotificationFrequency frequency);

    /**
     * Count alerts for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     * @return count of user alerts
     */
    long countByUserId(String userId);

    /**
     * Count active alerts for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     * @return count of active user alerts
     */
    long countByUserIdAndIsActiveTrue(String userId);

    /**
     * Find all active alerts that should be processed for daily digest.
     * Uses native SQL for date arithmetic compatibility.
     *
     * @return list of active daily alerts
     */
    @Query(value = """
        SELECT * FROM user_alerts a
        WHERE a.is_active = true
        AND a.notification_frequency = 'DAILY'
        AND (a.last_triggered_at IS NULL OR a.last_triggered_at < CURRENT_TIMESTAMP - INTERVAL '1 day')
        """, nativeQuery = true)
    List<UserAlert> findDailyAlertsToProcess();

    /**
     * Find all active alerts that should be processed for weekly digest.
     * Uses native SQL for date arithmetic compatibility.
     *
     * @return list of active weekly alerts
     */
    @Query(value = """
        SELECT * FROM user_alerts a
        WHERE a.is_active = true
        AND a.notification_frequency = 'WEEKLY'
        AND (a.last_triggered_at IS NULL OR a.last_triggered_at < CURRENT_TIMESTAMP - INTERVAL '7 days')
        """, nativeQuery = true)
    List<UserAlert> findWeeklyAlertsToProcess();

    /**
     * Find active per-record RNDG alerts watching any of the given catalog UUIDs.
     * Result is naturally bounded by {@code |uuids| × subscribers-per-record}.
     *
     * @param uuids the set of changed catalog entry UUIDs (from the current poll batch)
     * @return list of matching per-record alerts — never the full alert table
     */
    @Query("SELECT a FROM UserAlert a WHERE a.alertType = 'RNDG_CATALOG_UPDATE' AND a.isActive = true AND a.rndgEntryUuid IN :uuids")
    List<UserAlert> findActiveRndgAlertsByRndgEntryUuidIn(@Param("uuids") Collection<String> uuids);

    /**
     * Paginated query for wildcard category alerts — those with no topicCat and no
     * inspireThemeUri filter. They match every RNDG catalog change unconditionally.
     *
     * @param pageable page request (use CATEGORY_ALERT_PAGE_SIZE)
     * @return one page of wildcard category alerts
     */
    @Query("SELECT a FROM UserAlert a WHERE a.alertType = 'RNDG_CATALOG_UPDATE' AND a.isActive = true AND a.rndgEntryUuid IS NULL AND a.topicCat IS NULL AND a.inspireThemeUri IS NULL")
    Page<UserAlert> findActiveWildcardCategoryAlerts(Pageable pageable);

    /**
     * Paginated query for category-specific RNDG alerts pre-filtered by the topics and
     * themes that actually appear in the current poll batch.
     * <p>
     * Pass {@code Set.of("\0")} for whichever collection is empty to avoid an
     * illegal empty {@code IN ()} clause — the sentinel never matches a real value.
     * Java performs the authoritative match check after DB pre-filtering.
     * </p>
     *
     * @param topicCats  topic category codes from changed entries (e.g. {@code "farming"})
     * @param themeUris  INSPIRE theme URIs from changed entries
     * @param pageable   page request (use CATEGORY_ALERT_PAGE_SIZE)
     * @return one page of potentially matching category-specific alerts
     */
    @Query("SELECT a FROM UserAlert a WHERE a.alertType = 'RNDG_CATALOG_UPDATE' AND a.isActive = true AND a.rndgEntryUuid IS NULL AND (a.topicCat IN :topicCats OR a.inspireThemeUri IN :themeUris)")
    Page<UserAlert> findActiveCategoryAlertsByTopicsOrThemes(@Param("topicCats") Collection<String> topicCats, @Param("themeUris") Collection<String> themeUris, Pageable pageable);

    /**
     * @deprecated Use the targeted queries ({@link #findActiveRndgAlertsByRndgEntryUuidIn},
     * {@link #findActiveWildcardCategoryAlerts}, {@link #findActiveCategoryAlertsByTopicsOrThemes})
     * instead. This method loads the entire alert table into memory and will OOM under
     * high alert counts.
     */
    @Deprecated
    @Query("SELECT a FROM UserAlert a WHERE a.alertType = 'RNDG_CATALOG_UPDATE' AND a.isActive = true")
    List<UserAlert> findActiveRndgAlerts();

    /**
     * Delete all alerts for a specific user.
     *
     * @param userId the Keycloak internal user UUID
     */
    void deleteByUserId(String userId);
}

