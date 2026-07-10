package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import pt.gov.dgt.point.rest.entity.PlannedImprovement;

import java.time.LocalDateTime;

/**
 * DTO for planned improvement.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlannedImprovementDto {

    private Long id;
    private String title;
    private String description;
    private PlannedImprovement.ImprovementType improvementType;
    private PlannedImprovement.ImprovementPriority priority;
    private PlannedImprovement.ImprovementStatus status;
    private String targetVersion;
    private String estimatedEffort;
    private String assignedTo;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private String notes;
}

