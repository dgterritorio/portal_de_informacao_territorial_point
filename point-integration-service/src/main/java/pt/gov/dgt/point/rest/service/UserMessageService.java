package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.UserMessageDto;
import pt.gov.dgt.point.rest.entity.UserMessage;
import pt.gov.dgt.point.rest.repository.UserMessageRepository;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Service for managing user messages.
 * Handles both system-generated messages and person-to-person messages from administrators.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserMessageService {

    private final UserMessageRepository userMessageRepository;
    private final KeycloakUserManagementService keycloakUserManagementService;

    /**
     * Send a system message to a user.
     *
     * @param recipientUserId recipient's Keycloak internal user UUID
     * @param subject         message subject
     * @param content         message content
     * @param linkUrl         optional link URL
     * @return created message DTO
     */
    @Transactional
    public UserMessageDto sendSystemMessage(
            String recipientUserId,
            String subject,
            String content,
            String linkUrl
    ) {
        log.info("Sending system message to user '{}': {}", recipientUserId, subject);

        UserMessage message = UserMessage.builder()
                .recipientUserId(recipientUserId)
                .senderUserId(null)  // null for system messages
                .messageType(UserMessage.MessageType.SYSTEM)
                .subject(subject)
                .content(content)
                .linkUrl(linkUrl)
                .build();

        UserMessage savedMessage = userMessageRepository.save(message);
        return toDto(savedMessage);
    }

    /**
     * Send an admin message to a user (person-to-person).
     *
     * @param recipientUserId recipient's Keycloak internal user UUID
     * @param senderUserId    sender's Keycloak internal user UUID
     * @param subject         message subject
     * @param content         message content
     * @return created message DTO
     */
    @Transactional
    public UserMessageDto sendAdminMessage(
            String recipientUserId,
            String senderUserId,
            String subject,
            String content
    ) {
        log.info("Sending admin message from '{}' to '{}': {}", senderUserId, recipientUserId, subject);

        UserMessage message = UserMessage.builder()
                .recipientUserId(recipientUserId)
                .senderUserId(senderUserId)
                .messageType(UserMessage.MessageType.ADMIN)
                .subject(subject)
                .content(content)
                .build();

        UserMessage savedMessage = userMessageRepository.save(message);
        return toDto(savedMessage);
    }

    /**
     * Get all messages for a user.
     *
     * @param userId the Keycloak internal user UUID
     * @param limit  maximum number of messages to return
     * @return list of message DTOs
     */
    @Transactional(readOnly = true)
    public List<UserMessageDto> getUserMessages(String userId, int limit) {
        log.debug("Fetching messages for user '{}' (limit: {})", userId, limit);

        Pageable pageable = PageRequest.of(0, limit);
        List<UserMessage> messages = userMessageRepository
                .findByRecipientUserIdOrderByCreatedAtDesc(userId, pageable);

        return messages.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Get unread messages for a user.
     *
     * @param userId the Keycloak internal user UUID
     * @param limit  maximum number of messages to return
     * @return list of unread message DTOs
     */
    @Transactional(readOnly = true)
    public List<UserMessageDto> getUnreadMessages(String userId, int limit) {
        log.debug("Fetching unread messages for user '{}' (limit: {})", userId, limit);

        Pageable pageable = PageRequest.of(0, limit);
        List<UserMessage> messages = userMessageRepository
                .findByRecipientUserIdAndIsReadOrderByCreatedAtDesc(userId, false, pageable);

        return messages.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Get unread message count for a user.
     *
     * @param userId the Keycloak internal user UUID
     * @return count of unread messages
     */
    @Transactional(readOnly = true)
    public long getUnreadCount(String userId) {
        return userMessageRepository.countByRecipientUserIdAndIsRead(userId, false);
    }

    /**
     * Mark a message as read.
     *
     * @param messageId message ID
     * @param userId    the Keycloak internal user UUID (for security / ownership check)
     * @return true if message was marked as read
     */
    @Transactional
    public boolean markAsRead(Long messageId, String userId) {
        log.info("Marking message {} as read for user '{}'", messageId, userId);
        int updated = userMessageRepository.markAsRead(messageId, userId);
        return updated > 0;
    }

    /**
     * Mark all messages as read for a user.
     *
     * @param userId the Keycloak internal user UUID
     * @return number of messages marked as read
     */
    @Transactional
    public int markAllAsRead(String userId) {
        log.info("Marking all messages as read for user '{}'", userId);
        return userMessageRepository.markAllAsRead(userId);
    }

    /**
     * Convert entity to DTO.
     */
    private UserMessageDto toDto(UserMessage entity) {
        return UserMessageDto.builder()
                .id(entity.getId())
                .recipientUserId(entity.getRecipientUserId())
                .senderUserId(entity.getSenderUserId())
                .senderName(getSenderDisplayName(entity))
                .messageType(entity.getMessageType())
                .subject(entity.getSubject())
                .content(entity.getContent())
                .isRead(entity.getIsRead())
                .readAt(entity.getReadAt())
                .createdAt(entity.getCreatedAt())
                .linkUrl(entity.getLinkUrl())
                .metadata(entity.getMetadata())
                .broadcastGroupId(entity.getBroadcastGroupId())
                .build();
    }

    /**
     * Send a broadcast message to all users.
     *
     * @param senderUserId the sender's Keycloak internal user UUID
     * @param subject      message subject
     * @param content      message content
     * @return number of messages sent
     */
    @Transactional
    public int sendBroadcastMessage(
            String senderUserId,
            String subject,
            String content
    ) {
        log.info("Sending broadcast message from '{}': {}", senderUserId, subject);

        // All recipient rows for this broadcast share the same group ID so the
        // sent-history view can collapse them into a single entry with a recipient count.
        String broadcastGroupId = UUID.randomUUID().toString();

        // Get all user UUIDs from Keycloak frontend realm
        List<String> allUserIds = keycloakUserManagementService.getAllFrontendUserIds();

        log.info("Broadcasting to {} users (groupId: {})", allUserIds.size(), broadcastGroupId);

        int count = 0;
        for (String recipientUserId : allUserIds) {
            try {
                UserMessage message = UserMessage.builder()
                        .recipientUserId(recipientUserId)
                        .senderUserId(senderUserId)
                        .messageType(UserMessage.MessageType.ADMIN)
                        .subject(subject)
                        .content(content)
                        .broadcastGroupId(broadcastGroupId)
                        .build();

                userMessageRepository.save(message);
                count++;
            } catch (Exception e) {
                log.error("Failed to send broadcast message to user '{}'", recipientUserId, e);
            }
        }

        log.info("Broadcast message sent to {} users", count);
        return count;
    }

    /**
     * Get messages sent by a specific user (admin).
     *
     * @param senderUserId the sender's Keycloak internal user UUID
     * @param limit        maximum number of messages to return
     * @return list of sent message DTOs
     */
    @Transactional(readOnly = true)
    public List<UserMessageDto> getSentMessages(String senderUserId, int limit) {
        log.debug("Fetching sent messages for user '{}' (limit: {})", senderUserId, limit);

        // Load a generous batch so that grouping doesn't hide individual messages
        // when a large broadcast dominates the top of the list.
        Pageable pageable = PageRequest.of(0, Math.max(limit * 10, 500));
        List<UserMessage> all = userMessageRepository
                .findBySenderUserIdOrderByCreatedAtDesc(senderUserId, pageable);

        // Group: broadcasts share a broadcastGroupId; individual messages are keyed by their own id.
        // LinkedHashMap preserves insertion order (messages are already sorted newest-first).
        LinkedHashMap<String, List<UserMessage>> groups = new LinkedHashMap<>();
        for (UserMessage m : all) {
            String key = m.getBroadcastGroupId() != null
                    ? "b_" + m.getBroadcastGroupId()
                    : "i_" + m.getId();
            groups.computeIfAbsent(key, k -> new ArrayList<>()).add(m);
        }

        // One DTO per group: use the first (newest) row as the representative.
        return groups.values().stream()
                .map(group -> {
                    UserMessageDto dto = toDto(group.get(0));
                    dto.setRecipientCount(group.size());
                    return dto;
                })
                .limit(limit)
                .collect(Collectors.toList());
    }

    /**
     * Get message statistics.
     *
     * @return map with statistics
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getMessageStats() {
        log.debug("Fetching message statistics");

        Map<String, Object> stats = new HashMap<>();

        // Total messages
        long totalMessages = userMessageRepository.count();
        stats.put("totalMessages", totalMessages);

        // Unread messages
        long unreadMessages = userMessageRepository.countByIsRead(false);
        stats.put("unreadMessages", unreadMessages);

        // Messages by type
        long systemMessages = userMessageRepository.countByMessageType(UserMessage.MessageType.SYSTEM);
        long adminMessages = userMessageRepository.countByMessageType(UserMessage.MessageType.ADMIN);
        stats.put("systemMessages", systemMessages);
        stats.put("adminMessages", adminMessages);

        // Total unique recipients
        long uniqueRecipients = userMessageRepository.countDistinctRecipientUserIds();
        stats.put("uniqueRecipients", uniqueRecipients);

        return stats;
    }

    /**
     * Delete a message by ID (admin — no ownership check).
     *
     * @param messageId message ID to delete
     * @return true if deleted, false if not found
     */
    @Transactional
    public boolean deleteMessage(Long messageId) {
        log.info("Deleting message with ID: {}", messageId);

        Optional<UserMessage> messageOpt = userMessageRepository.findById(messageId);
        if (messageOpt.isEmpty()) {
            log.warn("Message with ID {} not found", messageId);
            return false;
        }

        userMessageRepository.deleteById(messageId);
        log.info("Message {} deleted successfully", messageId);
        return true;
    }

    /**
     * Soft-delete a message for the requesting user.
     * Sets recipient_deleted_at so the message disappears from the recipient's inbox
     * but the record is preserved — the backoffice sender can still see it in their sent history.
     * Ownership is enforced at the repository level: only the recipient can soft-delete their copy.
     *
     * @param messageId the message ID to delete
     * @param userId    the Keycloak internal user UUID (ownership check)
     * @return true if soft-deleted, false if not found, already deleted, or not owned by the user
     */
    @Transactional
    public boolean deleteMessageForUser(Long messageId, String userId) {
        log.info("User '{}' soft-deleting message {}", userId, messageId);

        int updated = userMessageRepository.softDeleteByIdAndRecipientUserId(messageId, userId);
        if (updated == 0) {
            log.warn("Message {} not found, already deleted, or not owned by user '{}'", messageId, userId);
            return false;
        }

        log.info("Message {} soft-deleted for user '{}'", messageId, userId);
        return true;
    }

    /**
     * Soft-delete all non-deleted messages for a user.
     * Sets recipient_deleted_at so messages disappear from the recipient's inbox
     * but the records are preserved — the backoffice sender can still see them in sent history.
     *
     * @param userId the Keycloak internal user UUID (ownership check)
     * @return number of messages soft-deleted
     */
    @Transactional
    public int deleteAllMessagesForUser(String userId) {
        log.info("User '{}' soft-deleting all messages", userId);

        int deletedCount = userMessageRepository.softDeleteAllByRecipientUserId(userId);

        log.info("User '{}' soft-deleted {} messages", userId, deletedCount);
        return deletedCount;
    }

    /**
     * Soft-delete selected messages for a user.
     * Sets recipient_deleted_at so messages disappear from the recipient's inbox
     * but the records are preserved — the backoffice sender can still see them in sent history.
     * Ownership is enforced at the repository level: only the recipient can soft-delete their copy.
     *
     * @param messageIds list of message IDs to delete
     * @param userId     the Keycloak internal user UUID (ownership check)
     * @return number of messages soft-deleted
     */
    @Transactional
    public int deleteSelectedMessagesForUser(List<Long> messageIds, String userId) {
        if (messageIds == null || messageIds.isEmpty()) {
            log.debug("User '{}' attempted to delete empty list of messages", userId);
            return 0;
        }

        log.info("User '{}' soft-deleting {} selected messages", userId, messageIds.size());

        int deletedCount = userMessageRepository.softDeleteByIdsAndRecipientUserId(messageIds, userId);

        log.info("User '{}' soft-deleted {} out of {} requested messages", userId, deletedCount, messageIds.size());
        return deletedCount;
    }

    /**
     * Get display name for sender.
     * SYSTEM messages show "Sistema PoInT"; ADMIN (backoffice) messages show the
     * generic brand name so no internal UUID or username leaks to end-users.
     */
    private String getSenderDisplayName(UserMessage message) {
        if (message.getMessageType() == UserMessage.MessageType.SYSTEM) {
            return "Sistema PoInT";
        }
        return "Administrador PoInT";
    }
}

