package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.UserProfileDto;
import pt.gov.dgt.point.rest.entity.UserProfile;
import pt.gov.dgt.point.rest.repository.UserProfileRepository;
import pt.gov.dgt.point.rest.service.KeycloakUserManagementService;

/**
 * Service for managing user profiles and preferences.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserProfileService {

    private final UserProfileRepository userProfileRepository;
    private final KeycloakUserManagementService keycloakUserManagementService;

    /**
     * Get user profile by Keycloak internal user UUID. Creates a new profile if it doesn't exist.
     *
     * @param userId the Keycloak internal user UUID (JWT sub claim)
     * @return user profile DTO
     */
    @Transactional
    public UserProfileDto getUserProfile(String userId) {
        log.debug("Fetching profile for user '{}'", userId);

        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    log.info("Creating new profile for user '{}'", userId);
                    UserProfile newProfile = UserProfile.builder()
                            .userId(userId)
                            .preferredLanguage("pt")
                            .build();
                    return userProfileRepository.save(newProfile);
                });

        return toDto(profile);
    }

    /**
     * Update user profile preferences.
     *
     * @param userId            the Keycloak internal user UUID (JWT sub claim)
     * @param preferredLanguage the preferred language code
     * @param dashboardConfig   JSON string with observatorio dashboard config (nullable)
     * @return updated user profile DTO
     */
    @Transactional
    public UserProfileDto updateUserProfile(String userId, String preferredLanguage, String dashboardConfig) {
        log.info("Updating profile for user '{}': language={}, hasDashboardConfig={}", userId, preferredLanguage, dashboardConfig != null);

        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseGet(() -> UserProfile.builder()
                        .userId(userId)
                        .build());

        if (preferredLanguage != null) {
            profile.setPreferredLanguage(preferredLanguage);
        }
        if (dashboardConfig != null) {
            profile.setDashboardConfig(dashboardConfig);
        }
        UserProfile savedProfile = userProfileRepository.save(profile);

        return toDto(savedProfile);
    }

    /**
     * Convert entity to DTO, enriching with the {@code phoneNumber} Keycloak attribute.
     * The phone is fetched via the Admin API so it is always reliable regardless of
     * whether the realm's User Profile schema exposes the attribute via the Account REST API.
     */
    private UserProfileDto toDto(UserProfile entity) {
        String phone = keycloakUserManagementService.getUserPhone(entity.getUserId());
        return UserProfileDto.builder()
                .id(entity.getId())
                .userId(entity.getUserId())
                .preferredLanguage(entity.getPreferredLanguage())
                .dashboardConfig(entity.getDashboardConfig())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .phoneNumber(phone)
                .build();
    }
}

