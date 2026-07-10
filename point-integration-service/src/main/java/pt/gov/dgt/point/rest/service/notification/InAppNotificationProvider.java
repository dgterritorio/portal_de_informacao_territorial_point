package pt.gov.dgt.point.rest.service.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.service.UserMessageService;

/**
 * In-app notification provider.
 *
 * This provider handles in-app notifications that are displayed within the application.
 * It creates UserMessage entries that users can view in their messages inbox.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class InAppNotificationProvider implements NotificationProvider {

    private final UserMessageService userMessageService;

    @Override
    public NotificationResult send(AlertNotification notification) {
        try {
            log.info("Creating in-app message for user {}: {} - {}",
                    notification.getUserId(),
                    notification.getSubject(),
                    notification.getContent());

            // Create a system message that will appear in the user's inbox
            var message = userMessageService.sendSystemMessage(
                    notification.getUserId(),
                    notification.getSubject(),
                    notification.getContent(),
                    null  // linkUrl - could be added to AlertNotification if needed
            );

            log.info("In-app message created with ID: {}", message.getId());
            return NotificationResult.success(message.getId().toString());

        } catch (Exception e) {
            log.error("Error creating in-app notification", e);
            return NotificationResult.failure("Exception: " + e.getMessage());
        }
    }

    @Override
    public AlertNotification.NotificationChannel getChannel() {
        return AlertNotification.NotificationChannel.IN_APP;
    }

    @Override
    public boolean isEnabled() {
        // In-app notifications are always enabled
        return true;
    }
}

