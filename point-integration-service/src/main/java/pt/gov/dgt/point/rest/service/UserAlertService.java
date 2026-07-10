package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.CreateUserAlertRequest;
import pt.gov.dgt.point.rest.dto.UpdateUserAlertRequest;
import pt.gov.dgt.point.rest.dto.UserAlertDto;
import pt.gov.dgt.point.rest.entity.UserAlert;
import pt.gov.dgt.point.rest.repository.UserAlertRepository;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for managing user alerts.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserAlertService {

    private final UserAlertRepository userAlertRepository;
    private final KeycloakUserManagementService keycloakUserManagementService;

    /**
     * Create a new user alert.
     * <p>
     * The notification email is taken from the authenticated user's Keycloak JWT
     * {@code email} claim. The phone number is fetched from the user's Keycloak
     * profile attributes ({@code phoneNumber}). Neither value is accepted from
     * the request body.
     *
     * @param userId  the Keycloak internal user UUID (JWT {@code sub} claim)
     * @param email   the email address from the JWT {@code email} claim
     * @param request the create request
     * @return the created alert DTO
     */
    @Transactional
    public UserAlertDto createAlert(String userId, String email, CreateUserAlertRequest request) {
        log.info("Creating alert for user: {}, type: {}", userId, request.alertType());

        // Resolve phone number from Keycloak user attributes
        String phone = keycloakUserManagementService.getUserPhone(userId);

        // Validate notification channel prerequisites against profile data
        validateChannelPrerequisites(request.notificationChannels(), email, phone);

        // Validate request based on alert type
        validateAlertRequest(request);

        UserAlert alert = UserAlert.builder()
                .userId(userId)
                .alertType(request.alertType())
                .name(request.name())
                .description(request.description())
                .dataServiceId(request.dataServiceId())
                .themeCategory(request.themeCategory())
                .topicCat(request.topicCat())
                .inspireThemeUri(request.inspireThemeUri())
                .rndgEntryUuid(request.rndgEntryUuid())
                .notificationChannels(String.join(",", request.notificationChannels()))
                .notificationEmail(email)
                .notificationPhone(phone)
                .isActive(true)
                .notificationFrequency(request.notificationFrequency())
                .triggerCount(0)
                .build();

        UserAlert savedAlert = userAlertRepository.save(alert);
        log.info("Alert created successfully with ID: {}", savedAlert.getId());

        return mapToDto(savedAlert);
    }

    /**
     * Update an existing user alert.
     * <p>
     * Contact info (email and phone) is always refreshed from Keycloak so that
     * if the user updated their profile, the alert picks up the latest values.
     *
     * @param userId  the Keycloak internal user UUID
     * @param email   the email address from the JWT {@code email} claim
     * @param alertId the alert ID
     * @param request the update request
     * @return the updated alert DTO
     */
    @Transactional
    public UserAlertDto updateAlert(String userId, String email, Long alertId, UpdateUserAlertRequest request) {
        log.info("Updating alert ID: {} for user: {}", alertId, userId);

        UserAlert alert = userAlertRepository.findByIdAndUserId(alertId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Alert not found or access denied"));

        // Always refresh contact info from Keycloak in case the user updated their profile
        String phone = keycloakUserManagementService.getUserPhone(userId);
        alert.setNotificationEmail(email);
        alert.setNotificationPhone(phone);

        // Update only non-null fields
        if (request.name() != null) {
            alert.setName(request.name());
        }
        if (request.description() != null) {
            alert.setDescription(request.description());
        }
        if (request.dataServiceId() != null) {
            alert.setDataServiceId(request.dataServiceId());
        }
        if (request.themeCategory() != null) {
            alert.setThemeCategory(request.themeCategory());
        }
        if (request.topicCat() != null) {
            alert.setTopicCat(request.topicCat());
        }
        if (request.inspireThemeUri() != null) {
            alert.setInspireThemeUri(request.inspireThemeUri());
        }
        if (request.notificationChannels() != null && !request.notificationChannels().isEmpty()) {
            List<String> channels = request.notificationChannels();
            validateChannelPrerequisites(channels, email, phone);
            alert.setNotificationChannels(String.join(",", channels));
        }
        if (request.isActive() != null) {
            alert.setIsActive(request.isActive());
        }
        if (request.notificationFrequency() != null) {
            alert.setNotificationFrequency(request.notificationFrequency());
        }

        alert.setUpdatedAt(LocalDateTime.now());
        UserAlert updatedAlert = userAlertRepository.save(alert);

        log.info("Alert updated successfully: {}", alertId);
        return mapToDto(updatedAlert);
    }

    /**
     * Delete a user alert.
     *
     * @param userId  the Keycloak internal user UUID
     * @param alertId the alert ID
     */
    @Transactional
    public void deleteAlert(String userId, Long alertId) {
        log.info("Deleting alert ID: {} for user: {}", alertId, userId);

        UserAlert alert = userAlertRepository.findByIdAndUserId(alertId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Alert not found or access denied"));

        userAlertRepository.delete(alert);
        log.info("Alert deleted successfully: {}", alertId);
    }

    /**
     * Get all alerts for a user.
     *
     * @param userId   the Keycloak internal user UUID
     * @param pageable pagination information
     * @return page of alert DTOs
     */
    @Transactional(readOnly = true)
    public Page<UserAlertDto> getUserAlerts(String userId, Pageable pageable) {
        return userAlertRepository.findByUserId(userId, pageable)
                .map(this::mapToDto);
    }

    /**
     * Get a specific alert by ID.
     *
     * @param userId  the Keycloak internal user UUID
     * @param alertId the alert ID
     * @return the alert DTO
     */
    @Transactional(readOnly = true)
    public UserAlertDto getAlert(String userId, Long alertId) {
        UserAlert alert = userAlertRepository.findByIdAndUserId(alertId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Alert not found or access denied"));
        return mapToDto(alert);
    }

    /**
     * Validate that the user's Keycloak profile has the contact details required
     * by the chosen notification channels.
     *
     * @throws IllegalArgumentException if a required contact detail is missing
     */
    private void validateChannelPrerequisites(List<String> channels, String email, String phone) {
        if (channels.contains("EMAIL") && (email == null || email.isBlank())) {
            throw new IllegalArgumentException(
                    "Your account does not have a verified email address. "
                    + "Please add one in your profile before subscribing to email notifications.");
        }
        if (channels.contains("SMS") && (phone == null || phone.isBlank())) {
            throw new IllegalArgumentException(
                    "Your account does not have a phone number. "
                    + "Please add one in your profile before subscribing to SMS notifications.");
        }
    }

    /**
     * Validate alert request based on alert type.
     */
    private void validateAlertRequest(CreateUserAlertRequest request) {
        if (request.alertType() == UserAlert.AlertType.DATA_SERVICE_UPDATE) {
            if (request.dataServiceId() == null || request.dataServiceId().isBlank()) {
                throw new IllegalArgumentException("Data service ID is required for DATA_SERVICE_UPDATE alerts");
            }
        } else if (request.alertType() == UserAlert.AlertType.THEME_PUBLICATION) {
            if (request.themeCategory() == null) {
                throw new IllegalArgumentException("Theme category is required for THEME_PUBLICATION alerts");
            }
        }
        // RNDG_CATALOG_UPDATE does not strictly require topicCat or inspireThemeUri
        // (wildcard subscription = all changes)
    }

    /**
     * Map UserAlert entity to DTO.
     */
    private UserAlertDto mapToDto(UserAlert alert) {
        List<String> channels = alert.getNotificationChannels() != null
                ? Arrays.asList(alert.getNotificationChannels().split(","))
                : List.of();

        return UserAlertDto.builder()
                .id(alert.getId())
                .userId(alert.getUserId())
                .alertType(alert.getAlertType())
                .name(alert.getName())
                .description(alert.getDescription())
                .dataServiceId(alert.getDataServiceId())
                .themeCategory(alert.getThemeCategory())
                .topicCat(alert.getTopicCat())
                .inspireThemeUri(alert.getInspireThemeUri())
                .rndgEntryUuid(alert.getRndgEntryUuid())
                .notificationChannels(channels)
                .notificationEmail(alert.getNotificationEmail())
                .notificationPhone(alert.getNotificationPhone())
                .isActive(alert.getIsActive())
                .notificationFrequency(alert.getNotificationFrequency())
                .lastTriggeredAt(alert.getLastTriggeredAt())
                .triggerCount(alert.getTriggerCount())
                .createdAt(alert.getCreatedAt())
                .updatedAt(alert.getUpdatedAt())
                .build();
    }
}

