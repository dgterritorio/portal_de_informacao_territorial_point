package pt.gov.dgt.point.rest.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.CreateUserAlertRequest;
import pt.gov.dgt.point.rest.dto.UpdateUserAlertRequest;
import pt.gov.dgt.point.rest.dto.UserAlertDto;
import pt.gov.dgt.point.rest.service.UserAlertService;

/**
 * REST controller for user alert management.
 */
@RestController
@RequestMapping("/api/v1/alerts")
@RequiredArgsConstructor
@Slf4j
public class UserAlertController extends AbstractController {

    private final UserAlertService userAlertService;

    /**
     * Create a new alert.
     * <p>
     * Notification email and phone number are resolved from the authenticated
     * user's Keycloak profile — the request body must not include them.
     */
    @PostMapping
    public ResponseEntity<UserAlertDto> createAlert(
            @Valid @RequestBody CreateUserAlertRequest request,
            Authentication authentication) {

        String userId = extractUserId(authentication);
        String email  = extractEmail(authentication);
        log.info("Creating alert for user: {}", userId);

        UserAlertDto alert = userAlertService.createAlert(userId, email, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(alert);
    }

    /**
     * Get all alerts for the authenticated user.
     */
    @GetMapping
    public ResponseEntity<Page<UserAlertDto>> getUserAlerts(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {

        String userId = extractUserId(authentication);
        log.info("Getting alerts for user: {}", userId);

        Page<UserAlertDto> alerts = userAlertService.getUserAlerts(userId, pageable);
        return ResponseEntity.ok(alerts);
    }

    /**
     * Get a specific alert by ID.
     */
    @GetMapping("/{alertId}")
    public ResponseEntity<UserAlertDto> getAlert(
            @PathVariable Long alertId,
            Authentication authentication) {

        String userId = extractUserId(authentication);
        log.info("Getting alert ID: {} for user: {}", alertId, userId);

        UserAlertDto alert = userAlertService.getAlert(userId, alertId);
        return ResponseEntity.ok(alert);
    }

    /**
     * Update an existing alert.
     * <p>
     * Contact info (email, phone) is always refreshed from Keycloak so the alert
     * reflects the latest profile data regardless of what was stored previously.
     */
    @PutMapping("/{alertId}")
    public ResponseEntity<UserAlertDto> updateAlert(
            @PathVariable Long alertId,
            @Valid @RequestBody UpdateUserAlertRequest request,
            Authentication authentication) {

        String userId = extractUserId(authentication);
        String email  = extractEmail(authentication);
        log.info("Updating alert ID: {} for user: {}", alertId, userId);

        UserAlertDto alert = userAlertService.updateAlert(userId, email, alertId, request);
        return ResponseEntity.ok(alert);
    }

    /**
     * Delete an alert.
     */
    @DeleteMapping("/{alertId}")
    public ResponseEntity<Void> deleteAlert(
            @PathVariable Long alertId,
            Authentication authentication) {

        String userId = extractUserId(authentication);
        log.info("Deleting alert ID: {} for user: {}", alertId, userId);

        userAlertService.deleteAlert(userId, alertId);
        return ResponseEntity.noContent().build();
    }

}

