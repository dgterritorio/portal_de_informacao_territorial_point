package pt.gov.dgt.point.rest.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pt.gov.dgt.point.rest.entity.UserAlert;

import java.util.List;

/**
 * Request DTO for creating a new user alert.
 */
public record CreateUserAlertRequest(
    @NotNull(message = "Alert type is required")
    UserAlert.AlertType alertType,

    @NotBlank(message = "Alert name is required")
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

    /** GeoNetwork UUID of the specific catalog record to watch (per-record subscription). */
    @Size(max = 200, message = "RNDG entry UUID must not exceed 200 characters")
    String rndgEntryUuid,

    @NotNull(message = "At least one notification channel is required")
    @Size(min = 1, message = "At least one notification channel is required")
    List<String> notificationChannels,

    @NotNull(message = "Notification frequency is required")
    UserAlert.NotificationFrequency notificationFrequency
) {
    // notificationEmail and notificationPhone are no longer accepted from the caller.
    // They are resolved from the authenticated user's Keycloak profile at subscription time.
}

