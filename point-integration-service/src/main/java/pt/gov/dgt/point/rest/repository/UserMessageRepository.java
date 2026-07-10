package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.UserMessage;

import java.util.List;

/**
 * Repository for UserMessage entity operations.
 * Provides database access for user messaging functionality.
 */
@Repository
public interface UserMessageRepository extends JpaRepository<UserMessage, Long> {

    /**
     * Find all non-deleted messages for a specific user, ordered by creation date (newest first).
     * Soft-deleted messages (recipient_deleted_at IS NOT NULL) are excluded.
     *
     * @param recipientUserId the recipient's Keycloak internal user UUID
     * @param pageable pagination parameters
     * @return list of messages visible to the recipient
     */
    @Query("SELECT m FROM UserMessage m WHERE m.recipientUserId = :recipientUserId " +
           "AND m.recipientDeletedAt IS NULL ORDER BY m.createdAt DESC")
    List<UserMessage> findByRecipientUserIdOrderByCreatedAtDesc(
            @Param("recipientUserId") String recipientUserId, Pageable pageable);

    /**
     * Find unread, non-deleted messages for a specific user.
     * Soft-deleted messages are excluded.
     *
     * @param recipientUserId the recipient's Keycloak internal user UUID
     * @param isRead read status (false for unread)
     * @param pageable pagination parameters
     * @return list of unread messages visible to the recipient
     */
    @Query("SELECT m FROM UserMessage m WHERE m.recipientUserId = :recipientUserId " +
           "AND m.isRead = :isRead AND m.recipientDeletedAt IS NULL ORDER BY m.createdAt DESC")
    List<UserMessage> findByRecipientUserIdAndIsReadOrderByCreatedAtDesc(
            @Param("recipientUserId") String recipientUserId,
            @Param("isRead") Boolean isRead,
            Pageable pageable
    );

    /**
     * Count unread, non-deleted messages for a specific user.
     * Soft-deleted messages are excluded.
     *
     * @param recipientUserId the recipient's Keycloak internal user UUID
     * @param isRead read status (false for unread)
     * @return count of unread messages visible to the recipient
     */
    @Query("SELECT COUNT(m) FROM UserMessage m WHERE m.recipientUserId = :recipientUserId " +
           "AND m.isRead = :isRead AND m.recipientDeletedAt IS NULL")
    long countByRecipientUserIdAndIsRead(
            @Param("recipientUserId") String recipientUserId,
            @Param("isRead") Boolean isRead);

    /**
     * Count total non-deleted messages for a specific user.
     * Soft-deleted messages are excluded.
     *
     * @param recipientUserId the recipient's Keycloak internal user UUID
     * @return total message count visible to the recipient
     */
    @Query("SELECT COUNT(m) FROM UserMessage m WHERE m.recipientUserId = :recipientUserId " +
           "AND m.recipientDeletedAt IS NULL")
    long countByRecipientUserId(@Param("recipientUserId") String recipientUserId);

    /**
     * Mark a message as read (only if it belongs to the recipient and is not soft-deleted).
     *
     * @param id message ID
     * @param recipientUserId the recipient's Keycloak internal user UUID (for security)
     */
    @Modifying(clearAutomatically = true)
    @Query("UPDATE UserMessage m SET m.isRead = true, m.readAt = CURRENT_TIMESTAMP " +
           "WHERE m.id = :id AND m.recipientUserId = :recipientUserId " +
           "AND m.recipientDeletedAt IS NULL")
    int markAsRead(@Param("id") Long id, @Param("recipientUserId") String recipientUserId);

    /**
     * Mark all non-deleted messages as read for a user.
     *
     * @param recipientUserId the recipient's Keycloak internal user UUID
     */
    @Modifying(clearAutomatically = true)
    @Query("UPDATE UserMessage m SET m.isRead = true, m.readAt = CURRENT_TIMESTAMP " +
           "WHERE m.recipientUserId = :recipientUserId AND m.isRead = false " +
           "AND m.recipientDeletedAt IS NULL")
    int markAllAsRead(@Param("recipientUserId") String recipientUserId);

    /**
     * Soft-delete a message for the recipient (sets recipient_deleted_at timestamp).
     * Only marks the message as deleted if it belongs to the user and is not already deleted.
     * The record is preserved so the sender can still see it in their sent history.
     *
     * @param id              message ID
     * @param recipientUserId the recipient's Keycloak internal user UUID (ownership check)
     * @return number of rows updated (1 = success, 0 = not found / already deleted / not owned)
     */
    @Modifying(clearAutomatically = true)
    @Query("UPDATE UserMessage m SET m.recipientDeletedAt = CURRENT_TIMESTAMP " +
           "WHERE m.id = :id AND m.recipientUserId = :recipientUserId " +
           "AND m.recipientDeletedAt IS NULL")
    int softDeleteByIdAndRecipientUserId(@Param("id") Long id, @Param("recipientUserId") String recipientUserId);

    /**
     * Soft-delete all non-deleted messages for a recipient (sets recipient_deleted_at timestamp).
     * Only marks messages as deleted if they belong to the user and are not already deleted.
     * The records are preserved so the sender can still see them in their sent history.
     *
     * @param recipientUserId the recipient's Keycloak internal user UUID (ownership check)
     * @return number of rows updated (count of messages soft-deleted)
     */
    @Modifying(clearAutomatically = true)
    @Query("UPDATE UserMessage m SET m.recipientDeletedAt = CURRENT_TIMESTAMP " +
           "WHERE m.recipientUserId = :recipientUserId " +
           "AND m.recipientDeletedAt IS NULL")
    int softDeleteAllByRecipientUserId(@Param("recipientUserId") String recipientUserId);

    /**
     * Soft-delete multiple messages by IDs for a recipient (sets recipient_deleted_at timestamp).
     * Only marks messages as deleted if they belong to the user and are not already deleted.
     * The records are preserved so the sender can still see them in their sent history.
     *
     * @param ids             list of message IDs to delete
     * @param recipientUserId the recipient's Keycloak internal user UUID (ownership check)
     * @return number of rows updated (count of messages soft-deleted)
     */
    @Modifying(clearAutomatically = true)
    @Query("UPDATE UserMessage m SET m.recipientDeletedAt = CURRENT_TIMESTAMP " +
           "WHERE m.id IN :ids AND m.recipientUserId = :recipientUserId " +
           "AND m.recipientDeletedAt IS NULL")
    int softDeleteByIdsAndRecipientUserId(@Param("ids") List<Long> ids, @Param("recipientUserId") String recipientUserId);

    /**
     * Hard-delete a message by ID and recipient user UUID (admin use / data purge).
     *
     * @param id              message ID
     * @param recipientUserId the recipient's Keycloak internal user UUID (for security)
     */
    void deleteByIdAndRecipientUserId(Long id, String recipientUserId);

    /**
     * Delete all messages for a user.
     *
     * @param recipientUserId the recipient's Keycloak internal user UUID
     */
    void deleteByRecipientUserId(String recipientUserId);

    /**
     * Find messages sent by a specific user (admin).
     *
     * @param senderUserId the sender's Keycloak internal user UUID
     * @param pageable pagination parameters
     * @return list of sent messages
     */
    List<UserMessage> findBySenderUserIdOrderByCreatedAtDesc(String senderUserId, Pageable pageable);

    /**
     * Get all distinct recipient user UUIDs.
     *
     * @return list of unique recipient user IDs
     */
    @Query("SELECT DISTINCT m.recipientUserId FROM UserMessage m")
    List<String> findDistinctRecipientUserIds();

    /**
     * Count messages by read status.
     *
     * @param isRead read status
     * @return count of messages
     */
    long countByIsRead(Boolean isRead);

    /**
     * Count messages by type.
     *
     * @param messageType message type
     * @return count of messages
     */
    long countByMessageType(UserMessage.MessageType messageType);

    /**
     * Count distinct recipient user UUIDs.
     *
     * @return count of unique recipients
     */
    @Query("SELECT COUNT(DISTINCT m.recipientUserId) FROM UserMessage m")
    long countDistinctRecipientUserIds();
}

