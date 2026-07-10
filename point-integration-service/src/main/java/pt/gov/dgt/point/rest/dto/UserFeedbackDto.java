package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.UserFeedback;

import java.time.LocalDateTime;

/**
 * DTO for user feedback.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserFeedbackDto {

    private Long id;
    private String username;
    private String email;
    private UserFeedback.FeedbackType feedbackType;
    private UserFeedback.FeedbackCategory category;
    private String subject;
    private String description;
    private String pageUrl;
    private String userAgent;
    private UserFeedback.FeedbackStatus status;
    private UserFeedback.FeedbackPriority priority;
    private String assignedTo;
    private String adminNotes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime resolvedAt;
}

