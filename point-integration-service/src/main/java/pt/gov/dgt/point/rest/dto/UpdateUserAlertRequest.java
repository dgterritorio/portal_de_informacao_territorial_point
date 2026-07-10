package pt.gov.dgt.point.rest.dto;

import jakarta.validation.constraints.Size;
import pt.gov.dgt.point.rest.entity.UserAlert;

import java.util.List;

/**
 * Request DTO for updating an existing user alert.
 */
public record UpdateUserAlertRequest(
    @Size(max = 200, message = "Alert name must not exceed 200 characters")
    String name,

    @Size(max = 1000, message = "Description must not exceed 1000 characters")
    String description,

    @Size(max = 200, message = "Data service ID must not exceed 200 characters")
    String dataServiceId,

    String themeCategory,

    @Size(max = 100, message = "Topic category must not exceed 100 characters")
    String topicCat,

    @Size(max = 200, message = "INSPIRE theme URI must not exceed 200 characters")
    String inspireThemeUri,

    @Size(min = 1, message = "At least one notification channel is required")
    List<String> notificationChannels,

    // notificationEmail and notificationPhone are resolved from the user's Keycloak
    // profile on every update — callers must not supply them.

    Boolean isActive,

    UserAlert.NotificationFrequency notificationFrequency
) {
}

