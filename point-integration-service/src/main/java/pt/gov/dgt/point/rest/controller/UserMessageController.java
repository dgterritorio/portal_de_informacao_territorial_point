package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.UserMessageDto;
import pt.gov.dgt.point.rest.service.UserMessageService;

import java.util.List;
import java.util.Map;

/**
 * REST controller for user messaging operations. Requires authentication via Keycloak JWT token.
 */
@RestController
@RequestMapping("/api/user/messages")
@RequiredArgsConstructor
@Slf4j
public class UserMessageController extends AbstractController {

  private final UserMessageService userMessageService;

  /**
   * Get messages for the authenticated user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param limit          maximum number of messages to return (default: 50)
   * @param unreadOnly     whether to return only unread messages (default: false)
   * @return list of messages
   */
  @GetMapping
  public ResponseEntity<List<UserMessageDto>> getMessages(
      Authentication authentication,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "false") boolean unreadOnly
  ) {
    String userId = extractUserId(authentication);
    log.info("Fetching messages for user '{}' (limit: {}, unreadOnly: {})", userId, limit, unreadOnly);

    List<UserMessageDto> messages = unreadOnly
        ? userMessageService.getUnreadMessages(userId, limit)
        : userMessageService.getUserMessages(userId, limit);

    return ResponseEntity.ok(messages);
  }

  /**
   * Get unread message count for the authenticated user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @return unread message count
   */
  @GetMapping("/unread-count")
  public ResponseEntity<Map<String, Long>> getUnreadCount(Authentication authentication) {
    String userId = extractUserId(authentication);
    long count = userMessageService.getUnreadCount(userId);
    return ResponseEntity.ok(Map.of("count", count));
  }

  /**
   * Mark a message as read.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param messageId      message ID
   * @return success response
   */
  @PutMapping("/{messageId}/read")
  public ResponseEntity<Map<String, Boolean>> markAsRead(
      Authentication authentication,
      @PathVariable Long messageId
  ) {
    String userId = extractUserId(authentication);
    log.info("Marking message {} as read for user '{}'", messageId, userId);

    boolean success = userMessageService.markAsRead(messageId, userId);
    return ResponseEntity.ok(Map.of("success", success));
  }

  /**
   * Mark all messages as read for the authenticated user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @return number of messages marked as read
   */
  @PutMapping("/mark-all-read")
  public ResponseEntity<Map<String, Integer>> markAllAsRead(Authentication authentication) {
    String userId = extractUserId(authentication);
    log.info("Marking all messages as read for user '{}'", userId);

    int count = userMessageService.markAllAsRead(userId);
    return ResponseEntity.ok(Map.of("count", count));
  }

  /**
   * Send an admin message to a user (admin only).
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param request        message request
   * @return created message
   */
  @PostMapping("/send")
  @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
  public ResponseEntity<UserMessageDto> sendAdminMessage(
      Authentication authentication,
      @RequestBody SendMessageRequest request
  ) {
    String senderUserId = extractUserId(authentication);
    log.info("Admin '{}' sending message to '{}'", senderUserId, request.recipientUserId());

    UserMessageDto message = userMessageService.sendAdminMessage(
        request.recipientUserId(),
        senderUserId,
        request.subject(),
        request.content()
    );

    return ResponseEntity.ok(message);
  }

  /**
   * Send a broadcast message to all users (admin only).
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param request        broadcast message request
   * @return number of messages sent
   */
  @PostMapping("/broadcast")
  @PreAuthorize("hasAnyAuthority('ROLE_ADMIN')")
  public ResponseEntity<Map<String, Integer>> sendBroadcastMessage(
      Authentication authentication,
      @RequestBody BroadcastMessageRequest request
  ) {
    String senderUserId = extractUserId(authentication);
    log.info("Admin '{}' sending broadcast message: {}", senderUserId, request.subject());

    int count = userMessageService.sendBroadcastMessage(
        senderUserId,
        request.subject(),
        request.content()
    );

    return ResponseEntity.ok(Map.of("count", count));
  }

  /**
   * Get sent messages history (admin only).
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param limit          maximum number of messages to return (default: 100)
   * @return list of sent messages
   */
  @GetMapping("/sent")
  @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
  public ResponseEntity<List<UserMessageDto>> getSentMessages(
      Authentication authentication,
      @RequestParam(defaultValue = "100") int limit
  ) {
    String userId = extractUserId(authentication);
    log.info("Admin '{}' fetching sent messages (limit: {})", userId, limit);

    List<UserMessageDto> messages = userMessageService.getSentMessages(userId, limit);
    return ResponseEntity.ok(messages);
  }

  /**
   * Get message statistics (admin only).
   *
   * @param authentication Spring Security authentication object containing JWT
   * @return message statistics
   */
  @GetMapping("/stats")
  @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR')")
  public ResponseEntity<Map<String, Object>> getMessageStats(Authentication authentication) {
    String userId = extractUserId(authentication);
    log.info("Admin '{}' fetching message statistics", userId);

    Map<String, Object> stats = userMessageService.getMessageStats();
    return ResponseEntity.ok(stats);
  }

  /**
   * Delete own message (user-facing — validates ownership via recipient username).
   * Users can only delete messages they received. Returns 204 on success, 404 if
   * not found or not owned by the requesting user.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param messageId      message ID to delete
   * @return 204 No Content on success, 404 if not found or not owned
   */
  @DeleteMapping("/{messageId}")
  public ResponseEntity<Void> deleteOwnMessage(
      Authentication authentication,
      @PathVariable Long messageId
  ) {
    String userId = extractUserId(authentication);
    log.info("User '{}' requesting deletion of message {}", userId, messageId);

    boolean deleted = userMessageService.deleteMessageForUser(messageId, userId);
    return deleted ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
  }

  /**
   * Delete all messages for the authenticated user (soft-delete).
   * Sets recipient_deleted_at so messages disappear from the recipient's inbox
   * but the records are preserved — the backoffice sender can still see them in sent history.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @return number of messages deleted
   */
  @DeleteMapping("/all")
  public ResponseEntity<Map<String, Integer>> deleteAllMessages(Authentication authentication) {
    String userId = extractUserId(authentication);
    log.info("User '{}' requesting deletion of all messages", userId);

    int count = userMessageService.deleteAllMessagesForUser(userId);
    return ResponseEntity.ok(Map.of("count", count));
  }

  /**
   * Delete selected messages for the authenticated user (soft-delete).
   * Sets recipient_deleted_at so messages disappear from the recipient's inbox
   * but the records are preserved — the backoffice sender can still see them in sent history.
   *
   * @param authentication Spring Security authentication object containing JWT
   * @param request        request containing list of message IDs to delete
   * @return number of messages deleted
   */
  @DeleteMapping("/batch")
  public ResponseEntity<Map<String, Integer>> deleteSelectedMessages(
      Authentication authentication,
      @RequestBody BatchDeleteRequest request
  ) {
    String userId = extractUserId(authentication);
    log.info("User '{}' requesting deletion of {} selected messages", userId, request.messageIds().size());

    int count = userMessageService.deleteSelectedMessagesForUser(request.messageIds(), userId);
    return ResponseEntity.ok(Map.of("count", count));
  }

  /**
   * Request DTO for sending messages.
   * Uses the recipient's Keycloak internal user UUID (immutable).
   */
  public record SendMessageRequest(
      String recipientUserId,
      String subject,
      String content
  ) {

  }

  /**
   * Request DTO for broadcast messages.
   */
  public record BroadcastMessageRequest(
      String subject,
      String content
  ) {

  }

  /**
   * Request DTO for batch delete operations.
   */
  public record BatchDeleteRequest(
      List<Long> messageIds
  ) {

  }
}

