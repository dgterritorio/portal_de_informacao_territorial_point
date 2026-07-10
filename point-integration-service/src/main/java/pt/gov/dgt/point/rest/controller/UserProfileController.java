package pt.gov.dgt.point.rest.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pt.gov.dgt.point.rest.dto.UserProfileDto;
import pt.gov.dgt.point.rest.service.KeycloakUserManagementService;
import pt.gov.dgt.point.rest.service.PhoneOtpService;
import pt.gov.dgt.point.rest.service.UserProfileService;

/**
 * REST controller for user profile operations.
 * Requires authentication via Keycloak JWT token.
 */
@RestController
@RequestMapping("/api/user/profile")
@RequiredArgsConstructor
@Slf4j
public class UserProfileController extends AbstractController {

    private final UserProfileService userProfileService;
    private final KeycloakUserManagementService userManagementService;
    private final PhoneOtpService phoneOtpService;

    /**
     * Get user profile for the authenticated user.
     *
     * @param authentication Spring Security authentication object containing JWT
     * @return user profile
     */
    @GetMapping
    public ResponseEntity<UserProfileDto> getUserProfile(Authentication authentication) {
        String userId = extractUserId(authentication);
        log.info("Fetching profile for user '{}'", userId);

        UserProfileDto profile = userProfileService.getUserProfile(userId);
        return ResponseEntity.ok(profile);
    }

    /**
     * Update user profile preferences.
     *
     * @param authentication Spring Security authentication object containing JWT
     * @param request request body containing preferences
     * @return updated user profile
     */
    @PutMapping
    public ResponseEntity<UserProfileDto> updateUserProfile(
            Authentication authentication,
            @RequestBody UpdateProfileRequest request
    ) {
        String userId = extractUserId(authentication);
        log.info("Updating profile for user '{}': language={}, hasDashboardConfig={}", userId, request.preferredLanguage(), request.dashboardConfig() != null);

        UserProfileDto profile = userProfileService.updateUserProfile(
                userId,
                request.preferredLanguage(),
                request.dashboardConfig()
        );

        return ResponseEntity.ok(profile);
    }

    /**
     * Change the password for the authenticated user.
     * Returns 204 on success, 400 if the current password is wrong.
     */
    @PostMapping("/password")
    public ResponseEntity<Void> changePassword(
            Authentication authentication,
            @RequestBody ChangePasswordRequest request
    ) {
        String username = extractUsername(authentication);
        log.info("Password change requested for user '{}'", username);
        try {
            userManagementService.changeUserPassword(username, request.currentPassword(), request.newPassword());
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            log.warn("Password change rejected for user '{}': {}", username, e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * Update the authenticated user's identity fields (name and/or email) via the Keycloak Admin API.
     * Returns 204 on success, 400 if the user is not found.
     */
    @PostMapping("/identity")
    public ResponseEntity<Void> updateIdentity(
            Authentication authentication,
            @RequestBody UpdateIdentityRequest request
    ) {
        String username = extractUsername(authentication);
        log.info("Identity update requested for user '{}'", username);
        try {
            userManagementService.updateUserIdentity(
                    username,
                    request.firstName(),
                    request.lastName(),
                    request.email()
            );
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            log.warn("Identity update rejected for user '{}': {}", username, e.getMessage());
            return ResponseEntity.badRequest().build();
        }
    }

    /**
     * Remove the authenticated user's phone number from their Keycloak profile.
     * Returns 204 on success (idempotent — no error if no phone was set).
     */
    @DeleteMapping("/phone")
    public ResponseEntity<Void> removePhone(Authentication authentication) {
        String userId = extractUserId(authentication);
        log.info("Phone removal requested for user '{}'", userId);
        try {
            userManagementService.removeUserPhone(userId);
            return ResponseEntity.noContent().build();
        } catch (Exception e) {
            log.warn("Phone removal failed for user '{}': {}", userId, e.getMessage());
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * Initiates OTP verification for a candidate phone number.
     * An SMS with a one-time code is sent to the number (unless dummy mode is active).
     * The phone is NOT saved to Keycloak until {@code POST /phone/verify} succeeds.
     * Returns 202 with the expiry window; 400 if the format is invalid.
     */
    @PostMapping("/phone")
    public ResponseEntity<Map<String, Object>> updatePhone(
            Authentication authentication,
            @Valid @RequestBody UpdatePhoneRequest request
    ) {
        String userId = extractUserId(authentication);
        log.info("Phone OTP initiation requested for user '{}'", userId);
        String locale = userProfileService.getUserProfile(userId).getPreferredLanguage();
        int expiryMinutes = phoneOtpService.initiateVerification(userId, request.phoneNumber(), locale);
        return ResponseEntity.accepted().body(Map.of("status", "OTP_SENT", "expiresInMinutes", expiryMinutes));
    }

    /**
     * Verifies the OTP code sent to the candidate phone number.
     * On success the phone number is saved to the user's Keycloak profile.
     * Returns 200 on success; 400 with an error key and extra context on failure.
     */
    @PostMapping("/phone/verify")
    public ResponseEntity<Map<String, Object>> verifyPhone(
            Authentication authentication,
            @Valid @RequestBody VerifyPhoneRequest request
    ) {
        String userId = extractUserId(authentication);
        log.info("Phone OTP verification requested for user '{}'", userId);
        PhoneOtpService.VerifyResult result = phoneOtpService.verifyCode(userId, request.code());
        return switch (result.outcome()) {
            case SUCCESS -> {
                try {
                    userManagementService.updateUserPhone(userId, result.phoneNumber());
                    yield ResponseEntity.ok().build();
                } catch (Exception e) {
                    log.error("Keycloak phone update failed after OTP verified for user '{}': {}", userId, e.getMessage());
                    yield ResponseEntity.internalServerError()
                            .body(Map.of("error", "KEYCLOAK_UPDATE_FAILED", "canRetry", false));
                }
            }
            case INVALID_CODE -> ResponseEntity.badRequest().body(
                    Map.of("error", "INVALID_CODE", "attemptsRemaining", result.attemptsRemaining()));
            case EXPIRED -> ResponseEntity.badRequest().body(
                    Map.of("error", "EXPIRED", "canRetry", true));
            case MAX_ATTEMPTS -> ResponseEntity.badRequest().body(
                    Map.of("error", "MAX_ATTEMPTS", "canRetry", false));
        };
    }

    /**
     * Request DTO for updating user profile.
     */
    public record UpdateProfileRequest(String preferredLanguage, String dashboardConfig) {}

    /**
     * Request DTO for updating identity fields.
     */
    public record UpdateIdentityRequest(String firstName, String lastName, String email) {}

    /**
     * Request DTO for changing password.
     */
    public record ChangePasswordRequest(String currentPassword, String newPassword) {}

    /**
     * Request DTO for updating the phone number.
     * Enforces Portuguese mobile format: 9 digits beginning with 9.
     */
    public record UpdatePhoneRequest(
            @NotBlank
            @Pattern(
                    regexp = "^9\\d{8}$",
                    message = "Phone number must be in Portuguese mobile format (9xxxxxxxx — 9 digits starting with 9)"
            )
            String phoneNumber
    ) {}

    /**
     * Request DTO for verifying the OTP code sent to the candidate phone number.
     */
    public record VerifyPhoneRequest(@NotBlank String code) {}
}

