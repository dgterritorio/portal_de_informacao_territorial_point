package pt.gov.dgt.point.rest.scheduler;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;
import pt.gov.dgt.point.rest.service.AlertNotificationService;
import pt.gov.dgt.point.rest.service.AlertTriggerService;
import pt.gov.dgt.point.rest.service.DgtNavigationService;
import pt.gov.dgt.point.rest.service.RndgAlertTriggerService;
import pt.gov.dgt.point.rest.service.RndgCatalogPollerService;
import pt.gov.dgt.point.rest.service.notification.NotificationDispatcher;

import java.util.List;

/**
 * Scheduled jobs for alert processing.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AlertScheduler {

    private final AlertTriggerService alertTriggerService;
    private final AlertNotificationService alertNotificationService;
    private final NotificationDispatcher notificationDispatcher;
    private final RndgCatalogPollerService rndgCatalogPollerService;
    private final RndgAlertTriggerService rndgAlertTriggerService;
    private final DgtNavigationService dgtNavigationService;

    /**
     * Process daily digest alerts.
     * Runs every day at 8:00 AM by default ({@code scheduler.cron.daily-digest}).
     */
    @Scheduled(cron = "${scheduler.cron.daily-digest:0 0 8 * * *}")
    public void processDailyDigests() {
        log.info("Starting daily digest processing");
        try {
            alertTriggerService.processDailyDigests();
            log.info("Daily digest processing completed successfully");
        } catch (Exception e) {
            log.error("Error processing daily digests", e);
        }
    }

    /**
     * Process weekly digest alerts.
     * Runs every Monday at 8:00 AM by default ({@code scheduler.cron.weekly-digest}).
     */
    @Scheduled(cron = "${scheduler.cron.weekly-digest:0 0 8 * * MON}")
    public void processWeeklyDigests() {
        log.info("Starting weekly digest processing");
        try {
            alertTriggerService.processWeeklyDigests();
            log.info("Weekly digest processing completed successfully");
        } catch (Exception e) {
            log.error("Error processing weekly digests", e);
        }
    }

    /**
     * Process pending notifications.
     * Runs every 5 minutes by default ({@code scheduler.cron.pending-notifications}).
     */
    @Scheduled(cron = "${scheduler.cron.pending-notifications:0 */5 * * * *}")
    public void processPendingNotifications() {
        log.info("Starting pending notification processing");
        try {
            int processedCount = notificationDispatcher.processPendingNotifications();
            log.info("Pending notification processing completed: {} notifications processed", processedCount);
        } catch (Exception e) {
            log.error("Error processing pending notifications", e);
        }
    }

    /**
     * Poll the RNDG catalog for updates and trigger matching alerts.
     * Runs every day at 6:00 AM.
     * <p>
     * A full catalog scan is performed on every run. Change detection is content-based:
     * an entry is included in the result list only when at least one of its stored fields
     * differs from the incoming value. Alerts are triggered directly against that list —
     * no secondary DB query by changeDate is needed.
     */
    @Scheduled(cron = "${rndg.catalog.cron:0 0 6 * * *}")
    public void pollRndgCatalog() {
        log.info("Starting RNDG catalog poll");
        try {
            List<RndgCatalogEntry> changedEntries = rndgCatalogPollerService.pollAndStore();

            if (!changedEntries.isEmpty()) {
                rndgAlertTriggerService.triggerAlertsForChangedEntries(changedEntries);
            }
            log.info("RNDG catalog poll completed: {} entries changed", changedEntries.size());
        } catch (Exception e) {
            log.error("Error polling RNDG catalog", e);
        }
    }

    /**
     * Refresh the DGT website navigation cache every 6 hours.
     * The {@link DgtNavigationService} also warms the cache at startup, so this
     * job only needs to keep it fresh thereafter.
     */
    @Scheduled(fixedDelayString = "${dgt.navigation.refresh-delay-ms:21600000}")
    public void refreshDgtNavigation() {
        log.info("DGT nav: scheduled cache refresh");
        try {
            dgtNavigationService.refresh();
            log.info("DGT nav: cache refresh completed");
        } catch (Exception e) {
            log.error("DGT nav: cache refresh failed", e);
        }
    }

    /**
     * Retry failed notifications.
     * Runs every hour by default ({@code scheduler.cron.retry-notifications}).
     */
    @Scheduled(cron = "${scheduler.cron.retry-notifications:0 0 * * * *}")
    public void retryFailedNotifications() {
        log.info("Starting failed notification retry");
        try {
            int retryCount = alertNotificationService.retryFailedNotifications(3);
            log.info("Failed notification retry completed: {} notifications retried", retryCount);
        } catch (Exception e) {
            log.error("Error retrying failed notifications", e);
        }
    }
}

