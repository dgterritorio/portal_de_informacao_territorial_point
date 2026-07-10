package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.UserMessage;
import java.time.LocalDateTime;

/**
 * DTO for user message data transfer.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserMessageDto {
    private Long id;
    private String recipientUserId;
    private String senderUserId;
    private String senderName;  // Display name of sender (for UI)
    private UserMessage.MessageType messageType;
    private String subject;
    private String content;
    private Boolean isRead;
    private LocalDateTime readAt;
    private LocalDateTime createdAt;
    private String linkUrl;
    private String metadata;
    /** UUID shared by all rows of the same broadcast; null for individual messages. */
    private String broadcastGroupId;
    /** Number of recipients for this message (1 for individual, N for broadcasts). */
    @Builder.Default
    private int recipientCount = 1;
}

