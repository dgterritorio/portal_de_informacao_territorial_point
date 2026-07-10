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
 * Entity representing a planned improvement.
 * Tracks improvements and features planned based on user feedback.
 */
@Entity
@Table(name = "planned_improvements")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlannedImprovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "improvement_type", nullable = false)
    private ImprovementType improvementType;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", nullable = false)
    @Builder.Default
    private ImprovementPriority priority = ImprovementPriority.NORMAL;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    @Builder.Default
    private ImprovementStatus status = ImprovementStatus.PLANNED;

    @Column(name = "target_version", length = 50)
    private String targetVersion;

    @Column(name = "estimated_effort", length = 50)
    private String estimatedEffort;

    @Column(name = "assigned_to")
    private String assignedTo;

    @Column(name = "created_by", nullable = false)
    private String createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    public enum ImprovementType {
        FEATURE,
        ENHANCEMENT,
        BUG_FIX,
        PERFORMANCE,
        ACCESSIBILITY
    }

    public enum ImprovementPriority {
        LOW,
        NORMAL,
        HIGH,
        URGENT
    }

    public enum ImprovementStatus {
        PLANNED,
        IN_PROGRESS,
        TESTING,
        COMPLETED,
        CANCELLED
    }
}

