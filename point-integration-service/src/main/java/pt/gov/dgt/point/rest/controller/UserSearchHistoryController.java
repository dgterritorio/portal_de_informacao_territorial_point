package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.UserSearchHistoryDto;
import pt.gov.dgt.point.rest.service.UserSearchHistoryService;

import java.util.List;
import java.util.Map;

/**
 * REST controller for user search history operations. Requires authentication via Keycloak JWT token.
 */
@RestController
@RequestMapping("/api/user/search-history")
@RequiredArgsConstructor
@Slf4j
public class UserSearchHistoryController extends AbstractController {

  private final UserSearchHistoryService userSearchHistoryService;

  /**
   * Get recent search history for the authenticated user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param limit          maximum number of results (default: 10)
   * @return list of recent searches
   */
  @GetMapping
  public ResponseEntity<List<UserSearchHistoryDto>> getSearchHistory(
      Authentication authentication,
      @RequestParam(defaultValue = "10") int limit
  ) {
    String userId = extractUserId(authentication);
    log.info("Fetching search history for user '{}' (limit: {})", userId, limit);

    List<UserSearchHistoryDto> history = userSearchHistoryService.getRecentSearches(userId, limit);
    return ResponseEntity.ok(history);
  }

  /**
   * Save a new search query for the authenticated user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param request        request body containing query and result count
   * @return success response
   */
  @PostMapping
  public ResponseEntity<Map<String, String>> saveSearchHistory(
      Authentication authentication,
      @RequestBody SaveSearchRequest request
  ) {
    String userId = extractUserId(authentication);
    log.info("Saving search history for user '{}': {}", userId, request.query());

    userSearchHistoryService.saveSearchHistory(
        userId,
        request.query(),
        request.resultCount()
    );

    return ResponseEntity.status(HttpStatus.CREATED)
        .body(Map.of("message", "Search history saved successfully"));
  }

  /**
   * Get total search count for the authenticated user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @return total search count
   */
  @GetMapping("/count")
  public ResponseEntity<Map<String, Long>> getSearchCount(Authentication authentication) {
    String userId = extractUserId(authentication);
    long count = userSearchHistoryService.getTotalSearchCount(userId);
    return ResponseEntity.ok(Map.of("count", count));
  }

  /**
   * Clear all search history for the authenticated user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @return success response
   */
  @DeleteMapping
  public ResponseEntity<Map<String, String>> clearSearchHistory(Authentication authentication) {
    String userId = extractUserId(authentication);
    log.info("Clearing search history for user '{}'", userId);

    userSearchHistoryService.clearSearchHistory(userId);
    return ResponseEntity.ok(Map.of("message", "Search history cleared successfully"));
  }

  /**
   * Request DTO for saving search history.
   */
  public record SaveSearchRequest(String query, Integer resultCount) {

  }
}

