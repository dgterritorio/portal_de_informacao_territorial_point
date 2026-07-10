package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.AlertNotification;

import java.time.LocalDateTime;

/**
 * DTO for AlertNotification entity.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertNotificationDto {

    private Long id;
    private Long alertId;
    private String userId;
    private AlertNotification.NotificationChannel channel;
    private String subject;
    private String content;
    private String recipientAddress;
    private AlertNotification.NotificationStatus status;
    private String errorMessage;
    private String providerMessageId;
    private LocalDateTime sentAt;
    private LocalDateTime createdAt;
    private Integer retryCount;
    private LocalDateTime lastRetryAt;
}

