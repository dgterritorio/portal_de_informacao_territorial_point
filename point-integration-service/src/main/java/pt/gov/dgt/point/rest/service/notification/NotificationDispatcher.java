package pt.gov.dgt.point.rest.service.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.repository.AlertNotificationRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Service that dispatches notifications to the appropriate provider.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationDispatcher {

    private final List<NotificationProvider> providers;
    private final AlertNotificationRepository alertNotificationRepository;

    /**
     * Process pending notifications.
     * This method should be called by a scheduled job.
     *
     * @return number of notifications processed
     */
    public int processPendingNotifications() {
        log.info("Processing pending notifications");

        List<AlertNotification> pendingNotifications = 
            alertNotificationRepository.findByStatus(AlertNotification.NotificationStatus.PENDING);

        log.info("Found {} pending notifications", pendingNotifications.size());

        int successCount = 0;
        int failureCount = 0;

        for (AlertNotification notification : pendingNotifications) {
            boolean success = dispatchNotification(notification);
            if (success) {
                successCount++;
            } else {
                failureCount++;
            }
        }

        log.info("Processed {} notifications: {} successful, {} failed", 
                pendingNotifications.size(), successCount, failureCount);

        return pendingNotifications.size();
    }

    /**
     * Dispatch a single notification to the appropriate provider.
     *
     * @param notification the notification to dispatch
     * @return true if successful, false otherwise
     */
    public boolean dispatchNotification(AlertNotification notification) {
        log.info("Dispatching notification ID: {} via channel: {}", 
                notification.getId(), notification.getChannel());

        // Find the appropriate provider
        NotificationProvider provider = findProvider(notification.getChannel());

        if (provider == null) {
            log.error("No provider found for channel: {}", notification.getChannel());
            updateNotificationStatus(notification, false, null, "No provider found for channel");
            return false;
        }

        if (!provider.isEnabled()) {
            log.warn("Provider for channel {} is not enabled", notification.getChannel());
            updateNotificationStatus(notification, false, null, "Provider not enabled");
            return false;
        }

        // Send the notification
        try {
            NotificationProvider.NotificationResult result = provider.send(notification);

            if (result.success()) {
                updateNotificationStatus(notification, true, result.providerMessageId(), null);
                return true;
            } else {
                updateNotificationStatus(notification, false, null, result.errorMessage());
                return false;
            }

        } catch (Exception e) {
            log.error("Exception while dispatching notification", e);
            updateNotificationStatus(notification, false, null, "Exception: " + e.getMessage());
            return false;
        }
    }

    /**
     * Find provider for a specific channel.
     */
    private NotificationProvider findProvider(AlertNotification.NotificationChannel channel) {
        Map<AlertNotification.NotificationChannel, NotificationProvider> providerMap = 
            providers.stream()
                .collect(Collectors.toMap(
                    NotificationProvider::getChannel,
                    Function.identity()
                ));

        return providerMap.get(channel);
    }

    /**
     * Update notification status in database.
     */
    private void updateNotificationStatus(
            AlertNotification notification,
            boolean success,
            String providerMessageId,
            String errorMessage) {

        if (success) {
            notification.setStatus(AlertNotification.NotificationStatus.SENT);
            notification.setSentAt(LocalDateTime.now());
            notification.setProviderMessageId(providerMessageId);
            notification.setErrorMessage(null);
        } else {
            notification.setStatus(AlertNotification.NotificationStatus.FAILED);
            notification.setErrorMessage(errorMessage);
        }

        alertNotificationRepository.save(notification);
    }
}

