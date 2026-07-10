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
import pt.gov.dgt.point.rest.dto.KeycloakUserDto;
import pt.gov.dgt.point.rest.dto.UserStatisticsDto;
import pt.gov.dgt.point.rest.service.KeycloakUserManagementService;

import java.util.List;

/**
 * REST controller for user management operations.
 * Provides endpoints for managing users via Keycloak integration.
 */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
@Slf4j
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
public class UserManagementController extends AbstractController {

    private final KeycloakUserManagementService userManagementService;

    /**
     * Get all users with pagination and search.
     *
     * @param realm realm name (optional, null for both realms)
     * @param search search query (optional)
     * @param page page number (default: 0)
     * @param size page size (default: 20)
     * @param sort sort field (default: username)
     * @return page of users
     */
    @GetMapping
    public ResponseEntity<Page<KeycloakUserDto>> getUsers(
            @RequestParam(required = false) String realm,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "username") String sort
    ) {
        log.info("Getting users - realm: {}, search: {}, page: {}, size: {}", realm, search, page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by(sort));
        Page<KeycloakUserDto> users = userManagementService.getUsers(realm, search, pageable);

        return ResponseEntity.ok(users);
    }

    /**
     * Get user by username.
     *
     * @param username username
     * @param realm realm name (default: point-frontend)
     * @return user details
     */
    @GetMapping("/{username}")
    public ResponseEntity<KeycloakUserDto> getUserByUsername(
            @PathVariable String username,
            @RequestParam(defaultValue = "point-frontend") String realm
    ) {
        log.info("Getting user '{}' from realm '{}'", username, realm);

        KeycloakUserDto user = userManagementService.getUserByUsername(username, realm);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(user);
    }

    /**
     * Get aggregated user statistics.
     *
     * @return user statistics
     */
    @GetMapping("/statistics")
    public ResponseEntity<UserStatisticsDto> getUserStatistics() {
        log.info("Getting user statistics");

        UserStatisticsDto statistics = userManagementService.getUserStatistics();
        return ResponseEntity.ok(statistics);
    }

    /**
     * Get list of currently active users (with sessions in the last 5 minutes).
     *
     * @return list of active usernames
     */
    @GetMapping("/active")
    public ResponseEntity<List<String>> getActiveUsers() {
        log.info("Getting active users");

        List<String> activeUsers = userManagementService.getActiveUsers();
        return ResponseEntity.ok(activeUsers);
    }
}

