package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.UserFeedback;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for UserFeedback entity operations.
 */
@Repository
public interface UserFeedbackRepository extends JpaRepository<UserFeedback, Long> {

    /**
     * Find feedback by username.
     */
    Page<UserFeedback> findByUsername(String username, Pageable pageable);

    /**
     * Find feedback by status.
     */
    Page<UserFeedback> findByStatus(UserFeedback.FeedbackStatus status, Pageable pageable);

    /**
     * Find feedback by type.
     */
    Page<UserFeedback> findByFeedbackType(UserFeedback.FeedbackType feedbackType, Pageable pageable);

    /**
     * Find feedback assigned to a specific admin.
     */
    Page<UserFeedback> findByAssignedTo(String assignedTo, Pageable pageable);

    /**
     * Search feedback by subject or description.
     */
    @Query("SELECT f FROM UserFeedback f WHERE " +
           "LOWER(f.subject) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(f.description) LIKE LOWER(CONCAT('%', :query, '%'))")
    Page<UserFeedback> searchFeedback(@Param("query") String query, Pageable pageable);

    /**
     * Count feedback by status.
     */
    long countByStatus(UserFeedback.FeedbackStatus status);

    /**
     * Count feedback by type.
     */
    long countByFeedbackType(UserFeedback.FeedbackType feedbackType);

    /**
     * Count feedback created in date range.
     */
    long countByCreatedAtBetween(LocalDateTime startDate, LocalDateTime endDate);

    /**
     * Find recent feedback.
     */
    List<UserFeedback> findTop10ByOrderByCreatedAtDesc();
}

