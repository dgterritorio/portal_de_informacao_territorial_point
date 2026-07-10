package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.AlertNotificationDto;
import pt.gov.dgt.point.rest.entity.AlertNotification;
import pt.gov.dgt.point.rest.entity.UserAlert;
import pt.gov.dgt.point.rest.repository.AlertNotificationRepository;
import pt.gov.dgt.point.rest.repository.UserAlertRepository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Service for managing alert notifications.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AlertNotificationService {

    private final AlertNotificationRepository alertNotificationRepository;
    private final UserAlertRepository userAlertRepository;

    /**
     * Send notification for an alert.
     *
     * @param alert the alert to send notification for
     * @param subject notification subject
     * @param content notification content
     */
    @Transactional
    public void sendNotification(UserAlert alert, String subject, String content) {
        log.info("Sending notification for alert ID: {}, type: {}", alert.getId(), alert.getAlertType());

        // Parse notification channels
        String[] channels = alert.getNotificationChannels().split(",");

        for (String channelStr : channels) {
            try {
                AlertNotification.NotificationChannel channel = 
                    AlertNotification.NotificationChannel.valueOf(channelStr.trim());

                String recipientAddress = getRecipientAddress(alert, channel);

                AlertNotification notification = AlertNotification.builder()
                        .alertId(alert.getId())
                        .userId(alert.getUserId())
                        .channel(channel)
                        .subject(subject)
                        .content(content)
                        .recipientAddress(recipientAddress)
                        .status(AlertNotification.NotificationStatus.PENDING)
                        .build();

                alertNotificationRepository.save(notification);
                log.info("Notification queued for channel: {}", channel);

                // TODO: Implement actual sending logic based on channel
                // For now, just mark as pending - will be processed by scheduled job

            } catch (IllegalArgumentException e) {
                log.error("Invalid notification channel: {}", channelStr, e);
            }
        }

        // Update alert trigger information
        alert.setLastTriggeredAt(LocalDateTime.now());
        alert.setTriggerCount(alert.getTriggerCount() + 1);
        userAlertRepository.save(alert);
    }

    /**
     * Send a notification for a single, already-resolved channel with pre-rendered content.
     * <p>
     * Used by {@code RndgAlertTriggerService} when the caller has already iterated channels
     * and rendered channel-specific content via FreeMarker templates.
     * The alert trigger counters are updated once per call.
     * </p>
     *
     * @param alert   the user alert subscription
     * @param channel the target notification channel
     * @param subject the notification subject/title
     * @param content the pre-rendered, channel-specific body content
     */
    @Transactional
    public void sendNotificationToChannel(UserAlert alert,
                                          AlertNotification.NotificationChannel channel,
                                          String subject,
                                          String content) {
        log.info("Queueing {} notification for alert ID: {}", channel, alert.getId());

        String recipientAddress = getRecipientAddress(alert, channel);

        AlertNotification notification = AlertNotification.builder()
                .alertId(alert.getId())
                .userId(alert.getUserId())
                .channel(channel)
                .subject(subject)
                .content(content)
                .recipientAddress(recipientAddress)
                .status(AlertNotification.NotificationStatus.PENDING)
                .build();

        alertNotificationRepository.save(notification);

        alert.setLastTriggeredAt(LocalDateTime.now());
        alert.setTriggerCount(alert.getTriggerCount() + 1);
        userAlertRepository.save(alert);
    }

    /**
     * Get notification history for a user.
     *
     * @param userId   the Keycloak internal user UUID
     * @param pageable pagination information
     * @return page of notification DTOs
     */
    @Transactional(readOnly = true)
    public Page<AlertNotificationDto> getUserNotifications(String userId, Pageable pageable) {
        return alertNotificationRepository.findByUserId(userId, pageable)
                .map(this::mapToDto);
    }

    /**
     * Get notification history for an alert.
     *
     * @param alertId the alert ID
     * @param pageable pagination information
     * @return page of notification DTOs
     */
    @Transactional(readOnly = true)
    public Page<AlertNotificationDto> getAlertNotifications(Long alertId, Pageable pageable) {
        return alertNotificationRepository.findByAlertId(alertId, pageable)
                .map(this::mapToDto);
    }

    /**
     * Retry failed notifications.
     *
     * @param maxRetries maximum number of retries
     * @return number of notifications retried
     */
    @Transactional
    public int retryFailedNotifications(int maxRetries) {
        log.info("Retrying failed notifications (max retries: {})", maxRetries);

        List<AlertNotification> failedNotifications = 
            alertNotificationRepository.findFailedNotificationsForRetry(maxRetries);

        int retryCount = 0;
        for (AlertNotification notification : failedNotifications) {
            notification.setStatus(AlertNotification.NotificationStatus.RETRYING);
            notification.setRetryCount(notification.getRetryCount() + 1);
            notification.setLastRetryAt(LocalDateTime.now());
            alertNotificationRepository.save(notification);

            // TODO: Implement actual retry logic based on channel

            retryCount++;
        }

        log.info("Retried {} failed notifications", retryCount);
        return retryCount;
    }

    /**
     * Get recipient address based on channel.
     */
    private String getRecipientAddress(UserAlert alert, AlertNotification.NotificationChannel channel) {
        return switch (channel) {
            case EMAIL -> alert.getNotificationEmail();
            case SMS -> alert.getNotificationPhone();
            case SPNE -> alert.getNotificationEmail(); // SPNE also uses email
            case IN_APP -> alert.getUserId(); // use immutable UUID for in-app routing
        };
    }

    /**
     * Map AlertNotification entity to DTO.
     */
    private AlertNotificationDto mapToDto(AlertNotification notification) {
        return AlertNotificationDto.builder()
                .id(notification.getId())
                .alertId(notification.getAlertId())
                .userId(notification.getUserId())
                .channel(notification.getChannel())
                .subject(notification.getSubject())
                .content(notification.getContent())
                .recipientAddress(notification.getRecipientAddress())
                .status(notification.getStatus())
                .errorMessage(notification.getErrorMessage())
                .providerMessageId(notification.getProviderMessageId())
                .sentAt(notification.getSentAt())
                .createdAt(notification.getCreatedAt())
                .retryCount(notification.getRetryCount())
                .lastRetryAt(notification.getLastRetryAt())
                .build();
    }
}

