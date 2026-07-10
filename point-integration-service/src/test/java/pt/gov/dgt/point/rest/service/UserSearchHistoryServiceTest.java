package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import pt.gov.dgt.point.rest.dto.UserSearchHistoryDto;
import pt.gov.dgt.point.rest.entity.UserSearchHistory;
import pt.gov.dgt.point.rest.repository.UserSearchHistoryRepository;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("UserSearchHistoryService")
class UserSearchHistoryServiceTest {

    @Mock
    private UserSearchHistoryRepository userSearchHistoryRepository;

    private UserSearchHistoryService service;

    @BeforeEach
    void setUp() {
        service = new UserSearchHistoryService(userSearchHistoryRepository);
    }

    @Nested
    @DisplayName("saveSearchHistory")
    class SaveSearchHistory {

        @Test
        @DisplayName("should save search history entry with correct fields")
        void shouldSaveSearchHistoryWithCorrectFields() {
            ArgumentCaptor<UserSearchHistory> captor = ArgumentCaptor.forClass(UserSearchHistory.class);
            when(userSearchHistoryRepository.save(captor.capture())).thenAnswer(invocation -> {
                UserSearchHistory entity = invocation.getArgument(0);
                entity.setId(1L);
                return entity;
            });

            service.saveSearchHistory("user-123", "cartografia", 42);

            verify(userSearchHistoryRepository).save(any(UserSearchHistory.class));
            UserSearchHistory saved = captor.getValue();
            assertThat(saved.getUserId()).isEqualTo("user-123");
            assertThat(saved.getQuery()).isEqualTo("cartografia");
            assertThat(saved.getResultCount()).isEqualTo(42);
        }

        @Test
        @DisplayName("should handle null result count")
        void shouldHandleNullResultCount() {
            ArgumentCaptor<UserSearchHistory> captor = ArgumentCaptor.forClass(UserSearchHistory.class);
            when(userSearchHistoryRepository.save(captor.capture())).thenAnswer(invocation -> {
                UserSearchHistory entity = invocation.getArgument(0);
                entity.setId(2L);
                return entity;
            });

            service.saveSearchHistory("user-456", "snig", null);

            UserSearchHistory saved = captor.getValue();
            assertThat(saved.getResultCount()).isNull();
        }

        @Test
        @DisplayName("should not throw when repository save fails")
        void shouldNotThrowWhenRepositorySaveFails() {
            when(userSearchHistoryRepository.save(any(UserSearchHistory.class)))
                    .thenThrow(new RuntimeException("DB error"));

            // Should not throw - the @Async method catches exceptions
            service.saveSearchHistory("user-789", "test", 5);
        }
    }

    @Nested
    @DisplayName("getRecentSearches")
    class GetRecentSearches {

        @Test
        @DisplayName("should return recent searches for a user")
        void shouldReturnRecentSearches() {
            LocalDateTime now = LocalDateTime.now();
            List<UserSearchHistory> history = List.of(
                    UserSearchHistory.builder()
                            .id(1L).userId("user-123").query("cartografia")
                            .resultCount(10).timestamp(now.minusMinutes(5)).build(),
                    UserSearchHistory.builder()
                            .id(2L).userId("user-123").query("ortofotomapa")
                            .resultCount(25).timestamp(now).build()
            );

            when(userSearchHistoryRepository.findByUserIdOrderByTimestampDesc(eq("user-123"), any(PageRequest.class)))
                    .thenReturn(history);

            List<UserSearchHistoryDto> result = service.getRecentSearches("user-123", 10);

            assertThat(result).hasSize(2);
            assertThat(result.get(0).getQuery()).isEqualTo("cartografia");
            assertThat(result.get(0).getResultCount()).isEqualTo(10);
            assertThat(result.get(1).getQuery()).isEqualTo("ortofotomapa");
            assertThat(result.get(1).getResultCount()).isEqualTo(25);
        }

        @Test
        @DisplayName("should return empty list when user has no history")
        void shouldReturnEmptyListWhenNoHistory() {
            when(userSearchHistoryRepository.findByUserIdOrderByTimestampDesc(eq("unknown-user"), any(PageRequest.class)))
                    .thenReturn(List.of());

            List<UserSearchHistoryDto> result = service.getRecentSearches("unknown-user", 10);

            assertThat(result).isEmpty();
        }

        @Test
        @DisplayName("should pass correct limit to repository")
        void shouldPassCorrectLimitToRepository() {
            when(userSearchHistoryRepository.findByUserIdOrderByTimestampDesc(eq("user-123"), any(PageRequest.class)))
                    .thenReturn(List.of());

            service.getRecentSearches("user-123", 5);

            ArgumentCaptor<PageRequest> pageCaptor = ArgumentCaptor.forClass(PageRequest.class);
            verify(userSearchHistoryRepository).findByUserIdOrderByTimestampDesc(eq("user-123"), pageCaptor.capture());
            assertThat(pageCaptor.getValue().getPageSize()).isEqualTo(5);
        }
    }

    @Nested
    @DisplayName("getTotalSearchCount")
    class GetTotalSearchCount {

        @Test
        @DisplayName("should return total search count for a user")
        void shouldReturnTotalSearchCount() {
            when(userSearchHistoryRepository.countByUserId("user-123")).thenReturn(42L);

            long result = service.getTotalSearchCount("user-123");

            assertThat(result).isEqualTo(42L);
        }

        @Test
        @DisplayName("should return zero for user with no searches")
        void shouldReturnZeroForNoSearches() {
            when(userSearchHistoryRepository.countByUserId("unknown-user")).thenReturn(0L);

            long result = service.getTotalSearchCount("unknown-user");

            assertThat(result).isZero();
        }
    }

    @Nested
    @DisplayName("clearSearchHistory")
    class ClearSearchHistory {

        @Test
        @DisplayName("should delete all history for a user")
        void shouldDeleteAllHistoryForUser() {
            service.clearSearchHistory("user-123");

            verify(userSearchHistoryRepository).deleteByUserId("user-123");
        }
    }
}