package pt.gov.dgt.point.rest.repository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import pt.gov.dgt.point.rest.entity.UserFeedback;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Repository tests for UserFeedbackRepository.
 * Uses H2 in-memory database with @DataJpaTest.
 */
@DataJpaTest
@ActiveProfiles("test")
class UserFeedbackRepositoryTest {

    @Autowired
    private UserFeedbackRepository userFeedbackRepository;

    private UserFeedback feedback1;
    private UserFeedback feedback2;
    private UserFeedback feedback3;

    @BeforeEach
    void setUp() {
        userFeedbackRepository.deleteAll();

        feedback1 = UserFeedback.builder()
                .username("user1")
                .email("user1@example.com")
                .feedbackType(UserFeedback.FeedbackType.BUG)
                .category(UserFeedback.FeedbackCategory.USABILITY)
                .subject("Login button not working")
                .description("The login button does not respond when clicked")
                .status(UserFeedback.FeedbackStatus.NEW)
                .priority(UserFeedback.FeedbackPriority.HIGH)
                .pageUrl("/login")
                .build();

        feedback2 = UserFeedback.builder()
                .username("user2")
                .email("user2@example.com")
                .feedbackType(UserFeedback.FeedbackType.FEATURE_REQUEST)
                .category(UserFeedback.FeedbackCategory.CONTENT)
                .subject("Add dark mode")
                .description("Please add a dark mode option")
                .status(UserFeedback.FeedbackStatus.UNDER_REVIEW)
                .priority(UserFeedback.FeedbackPriority.NORMAL)
                .assignedTo("admin1")
                .build();

        feedback3 = UserFeedback.builder()
                .username("user1")
                .feedbackType(UserFeedback.FeedbackType.PRAISE)
                .category(UserFeedback.FeedbackCategory.OTHER)
                .subject("Great platform")
                .description("I love using this platform")
                .status(UserFeedback.FeedbackStatus.COMPLETED)
                .priority(UserFeedback.FeedbackPriority.LOW)
                .build();

        userFeedbackRepository.saveAll(List.of(feedback1, feedback2, feedback3));
    }

    @Nested
    @DisplayName("Basic CRUD Operations")
    class BasicCrudTests {

        @Test
        @DisplayName("Should save and retrieve feedback by ID")
        void shouldSaveAndRetrieveById() {
            UserFeedback found = userFeedbackRepository.findById(feedback1.getId()).orElseThrow();
            assertThat(found.getSubject()).isEqualTo("Login button not working");
            assertThat(found.getUsername()).isEqualTo("user1");
            assertThat(found.getFeedbackType()).isEqualTo(UserFeedback.FeedbackType.BUG);
        }

        @Test
        @DisplayName("Should update feedback status")
        void shouldUpdateFeedbackStatus() {
            feedback1.setStatus(UserFeedback.FeedbackStatus.IN_PROGRESS);
            userFeedbackRepository.save(feedback1);

            UserFeedback found = userFeedbackRepository.findById(feedback1.getId()).orElseThrow();
            assertThat(found.getStatus()).isEqualTo(UserFeedback.FeedbackStatus.IN_PROGRESS);
        }

        @Test
        @DisplayName("Should delete feedback")
        void shouldDeleteFeedback() {
            userFeedbackRepository.delete(feedback1);
            assertThat(userFeedbackRepository.findById(feedback1.getId())).isEmpty();
            assertThat(userFeedbackRepository.count()).isEqualTo(2);
        }
    }

    @Nested
    @DisplayName("Find By Username")
    class FindByUsernameTests {

        @Test
        @DisplayName("Should find feedback by username with pagination")
        void shouldFindByUsername() {
            Page<UserFeedback> page = userFeedbackRepository.findByUsername("user1", PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(2);
            assertThat(page.getContent()).extracting("username").containsOnly("user1");
        }

        @Test
        @DisplayName("Should return empty page for non-existent username")
        void shouldReturnEmptyForNonExistentUsername() {
            Page<UserFeedback> page = userFeedbackRepository.findByUsername("nonexistent", PageRequest.of(0, 10));
            assertThat(page.getContent()).isEmpty();
        }
    }

    @Nested
    @DisplayName("Find By Status")
    class FindByStatusTests {

        @Test
        @DisplayName("Should find feedback by status with pagination")
        void shouldFindByStatus() {
            Page<UserFeedback> page = userFeedbackRepository.findByStatus(
                    UserFeedback.FeedbackStatus.NEW, PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(1);
            assertThat(page.getContent().get(0).getStatus()).isEqualTo(UserFeedback.FeedbackStatus.NEW);
        }

        @Test
        @DisplayName("Should count feedback by status")
        void shouldCountByStatus() {
            assertThat(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.NEW)).isEqualTo(1);
            assertThat(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.UNDER_REVIEW)).isEqualTo(1);
            assertThat(userFeedbackRepository.countByStatus(UserFeedback.FeedbackStatus.COMPLETED)).isEqualTo(1);
        }
    }

    @Nested
    @DisplayName("Find By Type")
    class FindByTypeTests {

        @Test
        @DisplayName("Should find feedback by type with pagination")
        void shouldFindByType() {
            Page<UserFeedback> page = userFeedbackRepository.findByFeedbackType(
                    UserFeedback.FeedbackType.BUG, PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(1);
            assertThat(page.getContent().get(0).getFeedbackType()).isEqualTo(UserFeedback.FeedbackType.BUG);
        }

        @Test
        @DisplayName("Should count feedback by type")
        void shouldCountByType() {
            assertThat(userFeedbackRepository.countByFeedbackType(UserFeedback.FeedbackType.BUG)).isEqualTo(1);
            assertThat(userFeedbackRepository.countByFeedbackType(UserFeedback.FeedbackType.FEATURE_REQUEST)).isEqualTo(1);
            assertThat(userFeedbackRepository.countByFeedbackType(UserFeedback.FeedbackType.PRAISE)).isEqualTo(1);
        }
    }

    @Nested
    @DisplayName("Find By Assigned Admin")
    class FindByAssignedTests {

        @Test
        @DisplayName("Should find feedback assigned to admin")
        void shouldFindByAssignedTo() {
            Page<UserFeedback> page = userFeedbackRepository.findByAssignedTo("admin1", PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(1);
            assertThat(page.getContent().get(0).getAssignedTo()).isEqualTo("admin1");
        }

        @Test
        @DisplayName("Should return empty for unassigned admin")
        void shouldReturnEmptyForUnassignedAdmin() {
            Page<UserFeedback> page = userFeedbackRepository.findByAssignedTo("admin99", PageRequest.of(0, 10));
            assertThat(page.getContent()).isEmpty();
        }
    }

    @Nested
    @DisplayName("Search Feedback")
    class SearchTests {

        @Test
        @DisplayName("Should search feedback by subject keyword")
        void shouldSearchBySubject() {
            Page<UserFeedback> page = userFeedbackRepository.searchFeedback("login", PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(1);
            assertThat(page.getContent().get(0).getSubject()).containsIgnoringCase("login");
        }

        @Test
        @DisplayName("Should search feedback by description keyword")
        void shouldSearchByDescription() {
            Page<UserFeedback> page = userFeedbackRepository.searchFeedback("dark mode", PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(1);
        }

        @Test
        @DisplayName("Should perform case-insensitive search")
        void shouldPerformCaseInsensitiveSearch() {
            Page<UserFeedback> page = userFeedbackRepository.searchFeedback("LOGIN", PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(1);
        }

        @Test
        @DisplayName("Should return empty for non-matching search")
        void shouldReturnEmptyForNonMatchingSearch() {
            Page<UserFeedback> page = userFeedbackRepository.searchFeedback("nonexistent", PageRequest.of(0, 10));
            assertThat(page.getContent()).isEmpty();
        }
    }

    @Nested
    @DisplayName("Date Range Queries")
    class DateRangeTests {

        @Test
        @DisplayName("Should count feedback created in date range")
        void shouldCountByCreatedAtBetween() {
            LocalDateTime start = LocalDateTime.now().minusDays(1);
            LocalDateTime end = LocalDateTime.now().plusDays(1);
            long count = userFeedbackRepository.countByCreatedAtBetween(start, end);
            assertThat(count).isEqualTo(3);
        }

        @Test
        @DisplayName("Should return zero for date range with no feedback")
        void shouldReturnZeroForDateRangeWithNoFeedback() {
            LocalDateTime start = LocalDateTime.now().minusDays(30);
            LocalDateTime end = LocalDateTime.now().minusDays(29);
            long count = userFeedbackRepository.countByCreatedAtBetween(start, end);
            assertThat(count).isEqualTo(0);
        }
    }

    @Nested
    @DisplayName("Recent Feedback")
    class RecentFeedbackTests {

        @Test
        @DisplayName("Should find top 10 recent feedback entries")
        void shouldFindTop10RecentFeedback() {
            List<UserFeedback> recent = userFeedbackRepository.findTop10ByOrderByCreatedAtDesc();
            assertThat(recent).hasSize(3);
            // Most recent first (ordered by createdAt desc)
        }
    }
}