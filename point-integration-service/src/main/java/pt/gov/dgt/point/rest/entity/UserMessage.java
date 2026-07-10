package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * UserMessage entity for storing messages sent to users.
 * Supports both system-generated messages and person-to-person messages from administrators.
 */
@Entity
@Table(name = "user_messages", indexes = {
    @Index(name = "idx_user_message_recipient_id", columnList = "recipient_user_id"),
    @Index(name = "idx_user_message_read_status", columnList = "recipient_user_id, is_read"),
    @Index(name = "idx_user_message_created", columnList = "created_at DESC")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Keycloak internal UUID of the message recipient (JWT sub claim). Immutable.
     */
    @Column(name = "recipient_user_id", nullable = false, length = 36)
    private String recipientUserId;

    /**
     * Keycloak internal UUID of the sender (null for system messages, admin UUID otherwise).
     */
    @Column(name = "sender_user_id", length = 36)
    private String senderUserId;

    /**
     * Type of message: SYSTEM or ADMIN
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "message_type", nullable = false, length = 20)
    @Builder.Default
    private MessageType messageType = MessageType.SYSTEM;

    /**
     * Message subject/title
     */
    @Column(name = "subject", nullable = false, length = 255)
    private String subject;

    /**
     * Message content/body
     */
    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    /**
     * Whether the message has been read
     */
    @Column(name = "is_read", nullable = false)
    @Builder.Default
    private Boolean isRead = false;

    /**
     * Timestamp when the message was read
     */
    @Column(name = "read_at")
    private LocalDateTime readAt;

    /**
     * Timestamp when the message was created
     */
    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Optional link/URL associated with the message
     */
    @Column(name = "link_url", length = 500)
    private String linkUrl;

    /**
     * Optional metadata in JSON format
     */
    @Column(name = "metadata", columnDefinition = "TEXT")
    private String metadata;

    /**
     * Timestamp when the recipient soft-deleted this message.
     * When set, the message is hidden from the recipient's inbox but the record is
     * preserved so the sender can still see it in their sent history.
     * Null means the message is still visible to the recipient.
     */
    @Column(name = "recipient_deleted_at")
    private LocalDateTime recipientDeletedAt;

    /**
     * UUID shared by all recipient rows created from the same broadcast.
     * Null for individual (person-to-person) messages.
     * Used to group broadcast recipients in the sent-history view so the backoffice
     * sees one entry per broadcast with a recipient count.
     */
    @Column(name = "broadcast_group_id", length = 36)
    private String broadcastGroupId;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    /**
     * Mark message as read
     */
    public void markAsRead() {
        this.isRead = true;
        this.readAt = LocalDateTime.now();
    }

    /**
     * Message type enum
     */
    public enum MessageType {
        SYSTEM,  // Automated system messages
        ADMIN    // Person-to-person messages from administrators
    }

}

