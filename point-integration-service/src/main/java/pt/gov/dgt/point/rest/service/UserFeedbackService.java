package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.UserFeedbackDto;
import pt.gov.dgt.point.rest.entity.UserFeedback;
import pt.gov.dgt.point.rest.repository.UserFeedbackRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Service for managing user feedback.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserFeedbackService {

    private final UserFeedbackRepository userFeedbackRepository;

    /**
     * Create new feedback.
     */
    @Transactional
    public UserFeedbackDto createFeedback(UserFeedbackDto dto) {
        log.info("Creating feedback from user '{}'", dto.getUsername());

        UserFeedback feedback = UserFeedback.builder()
                .username(dto.getUsername())
                .email(dto.getEmail())
                .feedbackType(dto.getFeedbackType())
                .category(dto.getCategory())
                .subject(dto.getSubject())
                .description(dto.getDescription())
                .pageUrl(dto.getPageUrl())
                .userAgent(dto.getUserAgent())
                .status(UserFeedback.FeedbackStatus.NEW)
                .priority(dto.getPriority() != null ? dto.getPriority() : UserFeedback.FeedbackPriority.NORMAL)
                .build();

        feedback = userFeedbackRepository.save(feedback);
        return toDto(feedback);
    }

    /**
     * Get feedback by ID.
     */
    public UserFeedbackDto getFeedback(Long id) {
        Optional<UserFeedback> feedback = userFeedbackRepository.findById(id);
        return feedback.map(this::toDto).orElse(null);
    }

    /**
     * Get all feedback with pagination.
     */
    public Page<UserFeedbackDto> getAllFeedback(Pageable pageable) {
        return userFeedbackRepository.findAll(pageable).map(this::toDto);
    }

    /**
     * Search feedback.
     */
    public Page<UserFeedbackDto> searchFeedback(String query, Pageable pageable) {
        return userFeedbackRepository.searchFeedback(query, pageable).map(this::toDto);
    }

    /**
     * Get feedback by status.
     */
    public Page<UserFeedbackDto> getFeedbackByStatus(UserFeedback.FeedbackStatus status, Pageable pageable) {
        return userFeedbackRepository.findByStatus(status, pageable).map(this::toDto);
    }

    /**
     * Update feedback.
     */
    @Transactional
    public UserFeedbackDto updateFeedback(Long id, UserFeedbackDto dto) {
        log.info("Updating feedback {}", id);

        Optional<UserFeedback> feedbackOpt = userFeedbackRepository.findById(id);
        if (feedbackOpt.isEmpty()) {
            return null;
        }

        UserFeedback feedback = feedbackOpt.get();
        feedback.setStatus(dto.getStatus());
        feedback.setPriority(dto.getPriority());
        feedback.setAssignedTo(dto.getAssignedTo());
        feedback.setAdminNotes(dto.getAdminNotes());

        if (dto.getStatus() == UserFeedback.FeedbackStatus.COMPLETED || 
            dto.getStatus() == UserFeedback.FeedbackStatus.REJECTED) {
            feedback.setResolvedAt(LocalDateTime.now());
        }

        feedback = userFeedbackRepository.save(feedback);
        return toDto(feedback);
    }

    /**
     * Delete feedback.
     */
    @Transactional
    public boolean deleteFeedback(Long id) {
        if (userFeedbackRepository.existsById(id)) {
            userFeedbackRepository.deleteById(id);
            return true;
        }
        return false;
    }

    /**
     * Get feedback statistics.
     */
    public FeedbackStatistics getStatistics() {
        long total = userFeedbackRepository.count();
        long newCount = userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.NEW);
        long underReview = userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.UNDER_REVIEW);
        long planned = userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.PLANNED);
        long completed = userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.COMPLETED);

        return new FeedbackStatistics(total, newCount, underReview, planned, completed);
    }

    /**
     * Convert entity to DTO.
     */
    private UserFeedbackDto toDto(UserFeedback feedback) {
        return UserFeedbackDto.builder()
                .id(feedback.getId())
                .username(feedback.getUsername())
                .email(feedback.getEmail())
                .feedbackType(feedback.getFeedbackType())
                .category(feedback.getCategory())
                .subject(feedback.getSubject())
                .description(feedback.getDescription())
                .pageUrl(feedback.getPageUrl())
                .userAgent(feedback.getUserAgent())
                .status(feedback.getStatus())
                .priority(feedback.getPriority())
                .assignedTo(feedback.getAssignedTo())
                .adminNotes(feedback.getAdminNotes())
                .createdAt(feedback.getCreatedAt())
                .updatedAt(feedback.getUpdatedAt())
                .resolvedAt(feedback.getResolvedAt())
                .build();
    }

    public record FeedbackStatistics(long total, long newCount, long underReview, long planned, long completed) {}
}

