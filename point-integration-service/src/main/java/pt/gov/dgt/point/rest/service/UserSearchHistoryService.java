package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pt.gov.dgt.point.rest.dto.UserSearchHistoryDto;
import pt.gov.dgt.point.rest.entity.UserSearchHistory;
import pt.gov.dgt.point.rest.repository.UserSearchHistoryRepository;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for managing user search history.
 * Provides functionality to save and retrieve authenticated user search queries.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserSearchHistoryService {

    private final UserSearchHistoryRepository userSearchHistoryRepository;

    /**
     * Save a search query for an authenticated user asynchronously.
     *
     * @param userId      the Keycloak internal user UUID (JWT sub claim)
     * @param query       the search query
     * @param resultCount number of results returned
     */
    @Async
    @Transactional
    public void saveSearchHistory(String userId, String query, Integer resultCount) {
        try {
            UserSearchHistory history = UserSearchHistory.builder()
                    .userId(userId)
                    .query(query)
                    .resultCount(resultCount)
                    .build();

            userSearchHistoryRepository.save(history);
            log.debug("Search history saved for user '{}': {}", userId, query);
        } catch (Exception e) {
            log.error("Failed to save search history for user '{}': {}", userId, e.getMessage());
        }
    }

    /**
     * Get recent search history for a user.
     *
     * @param userId the Keycloak internal user UUID
     * @param limit  maximum number of results to return
     * @return list of recent searches
     */
    @Transactional(readOnly = true)
    public List<UserSearchHistoryDto> getRecentSearches(String userId, int limit) {
        log.debug("Fetching recent searches for user '{}' (limit: {})", userId, limit);

        List<UserSearchHistory> history = userSearchHistoryRepository
                .findByUserIdOrderByTimestampDesc(userId, PageRequest.of(0, limit));

        return history.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    /**
     * Get total search count for a user.
     *
     * @param userId the Keycloak internal user UUID
     * @return total number of searches
     */
    @Transactional(readOnly = true)
    public long getTotalSearchCount(String userId) {
        return userSearchHistoryRepository.countByUserId(userId);
    }

    /**
     * Clear all search history for a user.
     *
     * @param userId the Keycloak internal user UUID
     */
    @Transactional
    public void clearSearchHistory(String userId) {
        log.info("Clearing search history for user '{}'", userId);
        userSearchHistoryRepository.deleteByUserId(userId);
    }

    /**
     * Convert entity to DTO.
     */
    private UserSearchHistoryDto toDto(UserSearchHistory entity) {
        return UserSearchHistoryDto.builder()
                .id(entity.getId())
                .query(entity.getQuery())
                .resultCount(entity.getResultCount())
                .timestamp(entity.getTimestamp())
                .build();
    }
}

