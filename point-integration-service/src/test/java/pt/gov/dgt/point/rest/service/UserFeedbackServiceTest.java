package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import pt.gov.dgt.point.rest.dto.UserFeedbackDto;
import pt.gov.dgt.point.rest.entity.UserFeedback;
import pt.gov.dgt.point.rest.repository.UserFeedbackRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link UserFeedbackService}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("UserFeedbackService Tests")
class UserFeedbackServiceTest {

    @Mock
    private UserFeedbackRepository userFeedbackRepository;

    private UserFeedbackService userFeedbackService;

    private UserFeedback testFeedback;
    private UserFeedbackDto testFeedbackDto;
    private final LocalDateTime now = LocalDateTime.now();

    @BeforeEach
    void setUp() {
        userFeedbackService = new UserFeedbackService(userFeedbackRepository);

        testFeedback = UserFeedback.builder()
                .id(1L)
                .username("testuser")
                .email("test@example.com")
                .feedbackType(UserFeedback.FeedbackType.BUG)
                .category(UserFeedback.FeedbackCategory.USABILITY)
                .subject("Test Subject")
                .description("Test Description")
                .pageUrl("https://example.com/page")
                .userAgent("Mozilla/5.0")
                .status(UserFeedback.FeedbackStatus.NEW)
                .priority(UserFeedback.FeedbackPriority.NORMAL)
                .createdAt(now)
                .updatedAt(now)
                .build();

        testFeedbackDto = UserFeedbackDto.builder()
                .username("testuser")
                .email("test@example.com")
                .feedbackType(UserFeedback.FeedbackType.BUG)
                .category(UserFeedback.FeedbackCategory.USABILITY)
                .subject("Test Subject")
                .description("Test Description")
                .pageUrl("https://example.com/page")
                .userAgent("Mozilla/5.0")
                .build();
    }

    @Nested
    @DisplayName("createFeedback")
    class CreateFeedbackTests {

        @Test
        @DisplayName("Should create feedback successfully with all fields")
        void shouldCreateFeedbackWithAllFields() {
            // Given
            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> {
                UserFeedback f = invocation.getArgument(0);
                f.setId(1L);
                f.setCreatedAt(now);
                f.setUpdatedAt(now);
                return f;
            });

            // When
            UserFeedbackDto result = userFeedbackService.createFeedback(testFeedbackDto);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getUsername()).isEqualTo("testuser");
            assertThat(result.getEmail()).isEqualTo("test@example.com");
            assertThat(result.getFeedbackType()).isEqualTo(UserFeedback.FeedbackType.BUG);
            assertThat(result.getCategory()).isEqualTo(UserFeedback.FeedbackCategory.USABILITY);
            assertThat(result.getSubject()).isEqualTo("Test Subject");
            assertThat(result.getDescription()).isEqualTo("Test Description");
            assertThat(result.getStatus()).isEqualTo(UserFeedback.FeedbackStatus.NEW);

            ArgumentCaptor<UserFeedback> captor = ArgumentCaptor.forClass(UserFeedback.class);
            verify(userFeedbackRepository).save(captor.capture());
            UserFeedback saved = captor.getValue();
            assertThat(saved.getStatus()).isEqualTo(UserFeedback.FeedbackStatus.NEW);
        }

        @Test
        @DisplayName("Should default priority to NORMAL when not specified")
        void shouldDefaultPriorityToNormal() {
            // Given
            UserFeedbackDto dto = UserFeedbackDto.builder()
                    .username("user1")
                    .feedbackType(UserFeedback.FeedbackType.FEATURE_REQUEST)
                    .subject("Feature")
                    .description("Desc")
                    .priority(null)
                    .build();

            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> {
                UserFeedback f = invocation.getArgument(0);
                f.setId(2L);
                return f;
            });

            // When
            UserFeedbackDto result = userFeedbackService.createFeedback(dto);

            // Then
            assertThat(result).isNotNull();

            ArgumentCaptor<UserFeedback> captor = ArgumentCaptor.forClass(UserFeedback.class);
            verify(userFeedbackRepository).save(captor.capture());
            UserFeedback saved = captor.getValue();
            assertThat(saved.getPriority()).isEqualTo(UserFeedback.FeedbackPriority.NORMAL);
        }

        @Test
        @DisplayName("Should set specified priority when provided")
        void shouldSetSpecifiedPriority() {
            // Given
            UserFeedbackDto dto = UserFeedbackDto.builder()
                    .username("user1")
                    .feedbackType(UserFeedback.FeedbackType.BUG)
                    .subject("Urgent Bug")
                    .description("Desc")
                    .priority(UserFeedback.FeedbackPriority.URGENT)
                    .build();

            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> {
                UserFeedback f = invocation.getArgument(0);
                f.setId(3L);
                return f;
            });

            // When
            UserFeedbackDto result = userFeedbackService.createFeedback(dto);

            // Then
            assertThat(result).isNotNull();

            ArgumentCaptor<UserFeedback> captor = ArgumentCaptor.forClass(UserFeedback.class);
            verify(userFeedbackRepository).save(captor.capture());
            UserFeedback saved = captor.getValue();
            assertThat(saved.getPriority()).isEqualTo(UserFeedback.FeedbackPriority.URGENT);
        }

        @Test
        @DisplayName("Should always set status to NEW on creation")
        void shouldAlwaysSetStatusToNew() {
            // Given
            UserFeedbackDto dto = UserFeedbackDto.builder()
                    .username("user1")
                    .feedbackType(UserFeedback.FeedbackType.COMPLAINT)
                    .subject("Complaint")
                    .description("Desc")
                    .status(UserFeedback.FeedbackStatus.COMPLETED) // Should be ignored
                    .build();

            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> {
                UserFeedback f = invocation.getArgument(0);
                f.setId(4L);
                return f;
            });

            // When
            userFeedbackService.createFeedback(dto);

            // Then
            ArgumentCaptor<UserFeedback> captor = ArgumentCaptor.forClass(UserFeedback.class);
            verify(userFeedbackRepository).save(captor.capture());
            assertThat(captor.getValue().getStatus()).isEqualTo(UserFeedback.FeedbackStatus.NEW);
        }
    }

    @Nested
    @DisplayName("getFeedback")
    class GetFeedbackTests {

        @Test
        @DisplayName("Should return feedback when found by ID")
        void shouldReturnFeedbackWhenFound() {
            // Given
            when(userFeedbackRepository.findById(1L)).thenReturn(Optional.of(testFeedback));

            // When
            UserFeedbackDto result = userFeedbackService.getFeedback(1L);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getId()).isEqualTo(1L);
            assertThat(result.getUsername()).isEqualTo("testuser");
            assertThat(result.getSubject()).isEqualTo("Test Subject");
        }

        @Test
        @DisplayName("Should return null when feedback not found")
        void shouldReturnNullWhenNotFound() {
            // Given
            when(userFeedbackRepository.findById(999L)).thenReturn(Optional.empty());

            // When
            UserFeedbackDto result = userFeedbackService.getFeedback(999L);

            // Then
            assertThat(result).isNull();
        }
    }

    @Nested
    @DisplayName("getAllFeedback")
    class GetAllFeedbackTests {

        @Test
        @DisplayName("Should return paginated feedback")
        void shouldReturnPaginatedFeedback() {
            // Given
            Pageable pageable = PageRequest.of(0, 10);
            Page<UserFeedback> feedbackPage = new PageImpl<>(List.of(testFeedback), pageable, 1);
            when(userFeedbackRepository.findAll(pageable)).thenReturn(feedbackPage);

            // When
            Page<UserFeedbackDto> result = userFeedbackService.getAllFeedback(pageable);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).getUsername()).isEqualTo("testuser");
            assertThat(result.getTotalElements()).isEqualTo(1);
        }

        @Test
        @DisplayName("Should return empty page when no feedback exists")
        void shouldReturnEmptyPage() {
            // Given
            Pageable pageable = PageRequest.of(0, 10);
            Page<UserFeedback> emptyPage = new PageImpl<>(List.of(), pageable, 0);
            when(userFeedbackRepository.findAll(pageable)).thenReturn(emptyPage);

            // When
            Page<UserFeedbackDto> result = userFeedbackService.getAllFeedback(pageable);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getContent()).isEmpty();
            assertThat(result.getTotalElements()).isEqualTo(0);
        }
    }

    @Nested
    @DisplayName("searchFeedback")
    class SearchFeedbackTests {

        @Test
        @DisplayName("Should search feedback by query")
        void shouldSearchFeedbackByQuery() {
            // Given
            String query = "Test";
            Pageable pageable = PageRequest.of(0, 10);
            Page<UserFeedback> feedbackPage = new PageImpl<>(List.of(testFeedback), pageable, 1);
            when(userFeedbackRepository.searchFeedback(eq(query), any(Pageable.class))).thenReturn(feedbackPage);

            // When
            Page<UserFeedbackDto> result = userFeedbackService.searchFeedback(query, pageable);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getContent()).hasSize(1);
            verify(userFeedbackRepository).searchFeedback(eq(query), eq(pageable));
        }
    }

    @Nested
    @DisplayName("getFeedbackByStatus")
    class GetFeedbackByStatusTests {

        @Test
        @DisplayName("Should return feedback filtered by status")
        void shouldReturnFeedbackByStatus() {
            // Given
            Pageable pageable = PageRequest.of(0, 10);
            Page<UserFeedback> feedbackPage = new PageImpl<>(List.of(testFeedback), pageable, 1);
            when(userFeedbackRepository.findByStatus(UserFeedback.FeedbackStatus.NEW, pageable)).thenReturn(feedbackPage);

            // When
            Page<UserFeedbackDto> result = userFeedbackService.getFeedbackByStatus(UserFeedback.FeedbackStatus.NEW, pageable);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).getStatus()).isEqualTo(UserFeedback.FeedbackStatus.NEW);
        }
    }

    @Nested
    @DisplayName("updateFeedback")
    class UpdateFeedbackTests {

        @Test
        @DisplayName("Should update feedback successfully")
        void shouldUpdateFeedbackSuccessfully() {
            // Given
            UserFeedbackDto updateDto = UserFeedbackDto.builder()
                    .status(UserFeedback.FeedbackStatus.UNDER_REVIEW)
                    .priority(UserFeedback.FeedbackPriority.HIGH)
                    .assignedTo("admin1")
                    .adminNotes("Looking into this")
                    .build();

            when(userFeedbackRepository.findById(1L)).thenReturn(Optional.of(testFeedback));
            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            UserFeedbackDto result = userFeedbackService.updateFeedback(1L, updateDto);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getStatus()).isEqualTo(UserFeedback.FeedbackStatus.UNDER_REVIEW);
            assertThat(result.getPriority()).isEqualTo(UserFeedback.FeedbackPriority.HIGH);
            assertThat(result.getAssignedTo()).isEqualTo("admin1");
            assertThat(result.getAdminNotes()).isEqualTo("Looking into this");
        }

        @Test
        @DisplayName("Should set resolvedAt when status is COMPLETED")
        void shouldSetResolvedAtWhenCompleted() {
            // Given
            UserFeedbackDto updateDto = UserFeedbackDto.builder()
                    .status(UserFeedback.FeedbackStatus.COMPLETED)
                    .priority(UserFeedback.FeedbackPriority.NORMAL)
                    .build();

            when(userFeedbackRepository.findById(1L)).thenReturn(Optional.of(testFeedback));
            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            UserFeedbackDto result = userFeedbackService.updateFeedback(1L, updateDto);

            // Then
            assertThat(result).isNotNull();
            ArgumentCaptor<UserFeedback> captor = ArgumentCaptor.forClass(UserFeedback.class);
            verify(userFeedbackRepository).save(captor.capture());
            assertThat(captor.getValue().getResolvedAt()).isNotNull();
        }

        @Test
        @DisplayName("Should set resolvedAt when status is REJECTED")
        void shouldSetResolvedAtWhenRejected() {
            // Given
            UserFeedbackDto updateDto = UserFeedbackDto.builder()
                    .status(UserFeedback.FeedbackStatus.REJECTED)
                    .priority(UserFeedback.FeedbackPriority.NORMAL)
                    .build();

            when(userFeedbackRepository.findById(1L)).thenReturn(Optional.of(testFeedback));
            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            UserFeedbackDto result = userFeedbackService.updateFeedback(1L, updateDto);

            // Then
            assertThat(result).isNotNull();
            ArgumentCaptor<UserFeedback> captor = ArgumentCaptor.forClass(UserFeedback.class);
            verify(userFeedbackRepository).save(captor.capture());
            assertThat(captor.getValue().getResolvedAt()).isNotNull();
        }

        @Test
        @DisplayName("Should NOT set resolvedAt when status is UNDER_REVIEW")
        void shouldNotSetResolvedAtWhenUnderReview() {
            // Given
            UserFeedbackDto updateDto = UserFeedbackDto.builder()
                    .status(UserFeedback.FeedbackStatus.UNDER_REVIEW)
                    .priority(UserFeedback.FeedbackPriority.NORMAL)
                    .build();

            when(userFeedbackRepository.findById(1L)).thenReturn(Optional.of(testFeedback));
            when(userFeedbackRepository.save(any(UserFeedback.class))).thenAnswer(invocation -> invocation.getArgument(0));

            // When
            userFeedbackService.updateFeedback(1L, updateDto);

            // Then
            ArgumentCaptor<UserFeedback> captor = ArgumentCaptor.forClass(UserFeedback.class);
            verify(userFeedbackRepository).save(captor.capture());
            assertThat(captor.getValue().getResolvedAt()).isNull();
        }

        @Test
        @DisplayName("Should return null when feedback not found for update")
        void shouldReturnNullWhenNotFoundForUpdate() {
            // Given
            when(userFeedbackRepository.findById(999L)).thenReturn(Optional.empty());

            // When
            UserFeedbackDto result = userFeedbackService.updateFeedback(999L, testFeedbackDto);

            // Then
            assertThat(result).isNull();
            verify(userFeedbackRepository, never()).save(any());
        }
    }

    @Nested
    @DisplayName("deleteFeedback")
    class DeleteFeedbackTests {

        @Test
        @DisplayName("Should delete feedback when exists")
        void shouldDeleteFeedbackWhenExists() {
            // Given
            when(userFeedbackRepository.existsById(1L)).thenReturn(true);

            // When
            boolean result = userFeedbackService.deleteFeedback(1L);

            // Then
            assertThat(result).isTrue();
            verify(userFeedbackRepository).deleteById(1L);
        }

        @Test
        @DisplayName("Should return false when feedback not found for deletion")
        void shouldReturnFalseWhenNotFound() {
            // Given
            when(userFeedbackRepository.existsById(999L)).thenReturn(false);

            // When
            boolean result = userFeedbackService.deleteFeedback(999L);

            // Then
            assertThat(result).isFalse();
            verify(userFeedbackRepository, never()).deleteById(any());
        }
    }

    @Nested
    @DisplayName("getStatistics")
    class GetStatisticsTests {

        @Test
        @DisplayName("Should return correct feedback statistics")
        void shouldReturnCorrectStatistics() {
            // Given
            when(userFeedbackRepository.count()).thenReturn(100L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.NEW)).thenReturn(30L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.UNDER_REVIEW)).thenReturn(20L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.PLANNED)).thenReturn(25L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.COMPLETED)).thenReturn(25L);

            // When
            UserFeedbackService.FeedbackStatistics stats = userFeedbackService.getStatistics();

            // Then
            assertThat(stats.total()).isEqualTo(100L);
            assertThat(stats.newCount()).isEqualTo(30L);
            assertThat(stats.underReview()).isEqualTo(20L);
            assertThat(stats.planned()).isEqualTo(25L);
            assertThat(stats.completed()).isEqualTo(25L);
        }

        @Test
        @DisplayName("Should return zero statistics when no feedback exists")
        void shouldReturnZeroStatisticsWhenNoFeedback() {
            // Given
            when(userFeedbackRepository.count()).thenReturn(0L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.NEW)).thenReturn(0L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.UNDER_REVIEW)).thenReturn(0L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.PLANNED)).thenReturn(0L);
            when(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.COMPLETED)).thenReturn(0L);

            // When
            UserFeedbackService.FeedbackStatistics stats = userFeedbackService.getStatistics();

            // Then
            assertThat(stats.total()).isEqualTo(0L);
            assertThat(stats.newCount()).isEqualTo(0L);
            assertThat(stats.underReview()).isEqualTo(0L);
            assertThat(stats.planned()).isEqualTo(0L);
            assertThat(stats.completed()).isEqualTo(0L);
        }
    }
}