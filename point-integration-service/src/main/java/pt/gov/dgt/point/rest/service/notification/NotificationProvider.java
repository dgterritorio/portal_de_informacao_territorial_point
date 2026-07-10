package pt.gov.dgt.point.rest.service.notification;

import pt.gov.dgt.point.rest.entity.AlertNotification;

/**
 * Interface for notification providers.
 * Implementations handle sending notifications through different channels.
 */
public interface NotificationProvider {

    /**
     * Send a notification.
     *
     * @param notification the notification to send
     * @return the result of the send operation
     */
    NotificationResult send(AlertNotification notification);

    /**
     * Get the channel this provider handles.
     *
     * @return the notification channel
     */
    AlertNotification.NotificationChannel getChannel();

    /**
     * Check if this provider is enabled/configured.
     *
     * @return true if the provider is ready to send notifications
     */
    boolean isEnabled();

    /**
     * Result of a notification send operation.
     */
    record NotificationResult(
        boolean success,
        String providerMessageId,
        String errorMessage
    ) {
        public static NotificationResult success(String providerMessageId) {
            return new NotificationResult(true, providerMessageId, null);
        }

        public static NotificationResult failure(String errorMessage) {
            return new NotificationResult(false, null, errorMessage);
        }
    }
}

