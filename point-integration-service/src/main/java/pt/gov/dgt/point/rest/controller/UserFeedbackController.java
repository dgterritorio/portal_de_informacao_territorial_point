package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.UserFeedbackDto;
import pt.gov.dgt.point.rest.entity.UserFeedback;
import pt.gov.dgt.point.rest.service.UserFeedbackService;

import java.util.Map;

/**
 * REST controller for user feedback management.
 *
 * User-facing endpoints are under /api/user/feedback (requires USER role)
 * Admin endpoints are under /api/admin/feedback (requires ADMIN/EDITOR/VIEWER roles)
 */
@RestController
@RequiredArgsConstructor
@Slf4j
public class UserFeedbackController extends AbstractController {

    private final UserFeedbackService userFeedbackService;

    /**
     * Create new feedback (authenticated user endpoint).
     * Available to all authenticated users (USER role from point-frontend realm).
     */
    @PostMapping("/api/user/feedback")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<UserFeedbackDto> createUserFeedback(
            Authentication authentication,
            @RequestBody UserFeedbackDto dto
    ) {
        String username = extractUsername(authentication);
        log.info("Creating feedback from user '{}': {}", username, dto.getSubject());

        dto.setUsername(username);
        UserFeedbackDto created = userFeedbackService.createFeedback(dto);
        return ResponseEntity.ok(created);
    }

    /**
     * Create new feedback (public endpoint - no authentication required).
     * Deprecated: Use /api/user/feedback with authentication instead.
     */
    @PostMapping("/api/admin/feedback/public")
    public ResponseEntity<UserFeedbackDto> createFeedbackPublic(@RequestBody UserFeedbackDto dto) {
        log.info("Creating public feedback: {}", dto.getSubject());
        UserFeedbackDto created = userFeedbackService.createFeedback(dto);
        return ResponseEntity.ok(created);
    }

    /**
     * Get all feedback with pagination (admin endpoint).
     */
    @GetMapping("/api/admin/feedback")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
    public ResponseEntity<Page<UserFeedbackDto>> getAllFeedback(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserFeedback.FeedbackStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sort,
            @RequestParam(defaultValue = "DESC") String direction
    ) {
        log.info("Getting feedback - search: {}, status: {}, page: {}, size: {}", search, status, page, size);

        Sort.Direction sortDirection = Sort.Direction.fromString(direction);
        Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sort));

        Page<UserFeedbackDto> feedback;
        if (search != null && !search.isEmpty()) {
            feedback = userFeedbackService.searchFeedback(search, pageable);
        } else if (status != null) {
            feedback = userFeedbackService.getFeedbackByStatus(status, pageable);
        } else {
            feedback = userFeedbackService.getAllFeedback(pageable);
        }

        return ResponseEntity.ok(feedback);
    }

    /**
     * Get feedback by ID (admin endpoint).
     */
    @GetMapping("/api/admin/feedback/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
    public ResponseEntity<UserFeedbackDto> getFeedback(@PathVariable Long id) {
        log.info("Getting feedback {}", id);
        UserFeedbackDto feedback = userFeedbackService.getFeedback(id);
        if (feedback == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(feedback);
    }

    /**
     * Update feedback (admin endpoint).
     */
    @PutMapping("/api/admin/feedback/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
    public ResponseEntity<UserFeedbackDto> updateFeedback(
            Authentication authentication,
            @PathVariable Long id,
            @RequestBody UserFeedbackDto dto
    ) {
        String username = extractUsername(authentication);
        log.info("Admin '{}' updating feedback {}", username, id);

        UserFeedbackDto updated = userFeedbackService.updateFeedback(id, dto);
        if (updated == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(updated);
    }

    /**
     * Delete feedback (admin endpoint).
     */
    @DeleteMapping("/api/admin/feedback/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Map<String, Boolean>> deleteFeedback(
            Authentication authentication,
            @PathVariable Long id
    ) {
        String username = extractUsername(authentication);
        log.info("Admin '{}' deleting feedback {}", username, id);

        boolean success = userFeedbackService.deleteFeedback(id);
        return ResponseEntity.ok(Map.of("success", success));
    }

    /**
     * Get feedback statistics (admin endpoint).
     */
    @GetMapping("/api/admin/feedback/statistics")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
    public ResponseEntity<UserFeedbackService.FeedbackStatistics> getStatistics() {
        log.info("Getting feedback statistics");
        UserFeedbackService.FeedbackStatistics stats = userFeedbackService.getStatistics();
        return ResponseEntity.ok(stats);
    }
}

