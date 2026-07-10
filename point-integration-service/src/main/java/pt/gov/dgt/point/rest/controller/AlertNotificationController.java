package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.AlertNotificationDto;
import pt.gov.dgt.point.rest.service.AlertNotificationService;

/**
 * REST controller for alert notification history.
 */
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
@Slf4j
public class AlertNotificationController extends AbstractController {

    private final AlertNotificationService alertNotificationService;

    /**
     * Get notification history for the authenticated user.
     */
    @GetMapping
    public ResponseEntity<Page<AlertNotificationDto>> getUserNotifications(
            @PageableDefault(size = 20, sort = "sentAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {

        String userId = extractUserId(authentication);
        log.info("Getting notifications for user: {}", userId);

        Page<AlertNotificationDto> notifications = alertNotificationService.getUserNotifications(userId, pageable);
        return ResponseEntity.ok(notifications);
    }

    /**
     * Get notification history for a specific alert.
     */
    @GetMapping("/alert/{alertId}")
    public ResponseEntity<Page<AlertNotificationDto>> getAlertNotifications(
            @PathVariable Long alertId,
            @PageableDefault(size = 20, sort = "sentAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {

        String userId = extractUserId(authentication);
        log.info("Getting notifications for alert ID: {} (user: {})", alertId, userId);

        Page<AlertNotificationDto> notifications = alertNotificationService.getAlertNotifications(alertId, pageable);
        return ResponseEntity.ok(notifications);
    }

}

