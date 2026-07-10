package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.PlannedImprovementDto;
import pt.gov.dgt.point.rest.entity.PlannedImprovement;
import pt.gov.dgt.point.rest.repository.PlannedImprovementRepository;

import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Service for managing planned improvements.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PlannedImprovementService {

    private final PlannedImprovementRepository plannedImprovementRepository;

    /**
     * Create new improvement.
     */
    @Transactional
    public PlannedImprovementDto createImprovement(PlannedImprovementDto dto, String createdBy) {
        log.info("Creating improvement: {}", dto.getTitle());

        PlannedImprovement improvement = PlannedImprovement.builder()
                .title(dto.getTitle())
                .description(dto.getDescription())
                .improvementType(dto.getImprovementType())
                .priority(dto.getPriority())
                .status(PlannedImprovement.ImprovementStatus.PLANNED)
                .targetVersion(dto.getTargetVersion())
                .estimatedEffort(dto.getEstimatedEffort())
                .assignedTo(dto.getAssignedTo())
                .createdBy(createdBy)
                .notes(dto.getNotes())
                .build();

        improvement = plannedImprovementRepository.save(improvement);
        return toDto(improvement);
    }

    /**
     * Get improvement by ID.
     */
    public PlannedImprovementDto getImprovement(Long id) {
        Optional<PlannedImprovement> improvement = plannedImprovementRepository.findById(id);
        return improvement.map(this::toDto).orElse(null);
    }

    /**
     * Get all improvements with pagination.
     */
    public Page<PlannedImprovementDto> getAllImprovements(Pageable pageable) {
        return plannedImprovementRepository.findAll(pageable).map(this::toDto);
    }

    /**
     * Search improvements.
     */
    public Page<PlannedImprovementDto> searchImprovements(String query, Pageable pageable) {
        return plannedImprovementRepository.searchImprovements(query, pageable).map(this::toDto);
    }

    /**
     * Get improvements by status.
     */
    public Page<PlannedImprovementDto> getImprovementsByStatus(
            PlannedImprovement.ImprovementStatus status, Pageable pageable) {
        return plannedImprovementRepository.findByStatus(status, pageable).map(this::toDto);
    }

    /**
     * Update improvement.
     */
    @Transactional
    public PlannedImprovementDto updateImprovement(Long id, PlannedImprovementDto dto) {
        log.info("Updating improvement {}", id);

        Optional<PlannedImprovement> improvementOpt = plannedImprovementRepository.findById(id);
        if (improvementOpt.isEmpty()) {
            return null;
        }

        PlannedImprovement improvement = improvementOpt.get();
        improvement.setTitle(dto.getTitle());
        improvement.setDescription(dto.getDescription());
        improvement.setImprovementType(dto.getImprovementType());
        improvement.setPriority(dto.getPriority());
        improvement.setStatus(dto.getStatus());
        improvement.setTargetVersion(dto.getTargetVersion());
        improvement.setEstimatedEffort(dto.getEstimatedEffort());
        improvement.setAssignedTo(dto.getAssignedTo());
        improvement.setNotes(dto.getNotes());

        // Update timestamps based on status
        if (dto.getStatus() == PlannedImprovement.ImprovementStatus.IN_PROGRESS && improvement.getStartedAt() == null) {
            improvement.setStartedAt(LocalDateTime.now());
        }
        if (dto.getStatus() == PlannedImprovement.ImprovementStatus.COMPLETED && improvement.getCompletedAt() == null) {
            improvement.setCompletedAt(LocalDateTime.now());
        }

        improvement = plannedImprovementRepository.save(improvement);
        return toDto(improvement);
    }

    /**
     * Delete improvement.
     */
    @Transactional
    public boolean deleteImprovement(Long id) {
        if (plannedImprovementRepository.existsById(id)) {
            plannedImprovementRepository.deleteById(id);
            return true;
        }
        return false;
    }

    /**
     * Get improvement statistics.
     */
    public ImprovementStatistics getStatistics() {
        long total = plannedImprovementRepository.count();
        long planned = plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.PLANNED);
        long inProgress = plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.IN_PROGRESS);
        long completed = plannedImprovementRepository.countByStatus(PlannedImprovement.ImprovementStatus.COMPLETED);

        return new ImprovementStatistics(total, planned, inProgress, completed);
    }

    /**
     * Convert entity to DTO.
     */
    private PlannedImprovementDto toDto(PlannedImprovement improvement) {
        return PlannedImprovementDto.builder()
                .id(improvement.getId())
                .title(improvement.getTitle())
                .description(improvement.getDescription())
                .improvementType(improvement.getImprovementType())
                .priority(improvement.getPriority())
                .status(improvement.getStatus())
                .targetVersion(improvement.getTargetVersion())
                .estimatedEffort(improvement.getEstimatedEffort())
                .assignedTo(improvement.getAssignedTo())
                .createdBy(improvement.getCreatedBy())
                .createdAt(improvement.getCreatedAt())
                .updatedAt(improvement.getUpdatedAt())
                .startedAt(improvement.getStartedAt())
                .completedAt(improvement.getCompletedAt())
                .notes(improvement.getNotes())
                .build();
    }

    public record ImprovementStatistics(long total, long planned, long inProgress, long completed) {}
}

