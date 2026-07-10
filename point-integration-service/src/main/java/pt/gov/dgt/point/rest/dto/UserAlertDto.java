package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.UserAlert;

import java.time.LocalDateTime;
import java.util.List;

/**
 * DTO for UserAlert entity.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserAlertDto {

    private Long id;
    private String userId;
    private UserAlert.AlertType alertType;
    private String name;
    private String description;
    private String dataServiceId;
    private String themeCategory;
    private String topicCat;
    private String inspireThemeUri;
    private String rndgEntryUuid;
    private List<String> notificationChannels;
    private String notificationEmail;
    private String notificationPhone;
    private Boolean isActive;
    private UserAlert.NotificationFrequency notificationFrequency;
    private LocalDateTime lastTriggeredAt;
    private Integer triggerCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

