package pt.gov.dgt.point.rest.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Entity representing user feedback.
 * Stores feedback from both authenticated and anonymous users.
 */
@Entity
@Table(name = "user_feedback")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserFeedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Keycloak username (null for anonymous feedback)
     */
    @Column(name = "username")
    private String username;

    /**
     * Contact email (optional)
     */
    @Column(name = "email")
    private String email;

    /**
     * Type of feedback
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "feedback_type", nullable = false)
    private FeedbackType feedbackType;

    /**
     * Category of feedback
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "category")
    private FeedbackCategory category;

    /**
     * Subject/title of feedback
     */
    @Column(name = "subject", nullable = false)
    private String subject;

    /**
     * Detailed description
     */
    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    /**
     * URL where feedback was submitted
     */
    @Column(name = "page_url", length = 500)
    private String pageUrl;

    /**
     * Browser/device information
     */
    @Column(name = "user_agent", columnDefinition = "TEXT")
    private String userAgent;

    /**
     * Current status of feedback
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    @Builder.Default
    private FeedbackStatus status = FeedbackStatus.NEW;

    /**
     * Priority level
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "priority")
    @Builder.Default
    private FeedbackPriority priority = FeedbackPriority.NORMAL;

    /**
     * Admin username assigned to handle this feedback
     */
    @Column(name = "assigned_to")
    private String assignedTo;

    /**
     * Internal notes from admins
     */
    @Column(name = "admin_notes", columnDefinition = "TEXT")
    private String adminNotes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    public enum FeedbackType {
        BUG,
        FEATURE_REQUEST,
        IMPROVEMENT,
        COMPLAINT,
        PRAISE,
        OTHER
    }

    public enum FeedbackCategory {
        USABILITY,
        PERFORMANCE,
        CONTENT,
        ACCESSIBILITY,
        OTHER
    }

    public enum FeedbackStatus {
        NEW,
        UNDER_REVIEW,
        PLANNED,
        IN_PROGRESS,
        COMPLETED,
        REJECTED
    }

    public enum FeedbackPriority {
        LOW,
        NORMAL,
        HIGH,
        URGENT
    }
}

