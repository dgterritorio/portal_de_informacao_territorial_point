package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.PlannedImprovement;

import java.util.List;

/**
 * Repository for PlannedImprovement entity operations.
 */
@Repository
public interface PlannedImprovementRepository extends JpaRepository<PlannedImprovement, Long> {

    /**
     * Find improvements by status.
     */
    Page<PlannedImprovement> findByStatus(PlannedImprovement.ImprovementStatus status, Pageable pageable);

    /**
     * Find improvements by type.
     */
    Page<PlannedImprovement> findByImprovementType(PlannedImprovement.ImprovementType improvementType, Pageable pageable);

    /**
     * Find improvements assigned to a specific admin.
     */
    Page<PlannedImprovement> findByAssignedTo(String assignedTo, Pageable pageable);

    /**
     * Find improvements by target version.
     */
    Page<PlannedImprovement> findByTargetVersion(String targetVersion, Pageable pageable);

    /**
     * Search improvements by title or description.
     */
    @Query("SELECT i FROM PlannedImprovement i WHERE " +
           "LOWER(i.title) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(i.description) LIKE LOWER(CONCAT('%', :query, '%'))")
    Page<PlannedImprovement> searchImprovements(@Param("query") String query, Pageable pageable);

    /**
     * Count improvements by status.
     */
    long countByStatus(PlannedImprovement.ImprovementStatus status);

    /**
     * Count improvements by type.
     */
    long countByImprovementType(PlannedImprovement.ImprovementType improvementType);

    /**
     * Find recent improvements.
     */
    List<PlannedImprovement> findTop10ByOrderByCreatedAtDesc();
}

