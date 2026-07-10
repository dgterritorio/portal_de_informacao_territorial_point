package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import pt.gov.dgt.point.rest.dto.PerformanceMetricsDto;
import pt.gov.dgt.point.rest.dto.SearchAnalyticsDto;
import pt.gov.dgt.point.rest.dto.TopQueryDto;
import pt.gov.dgt.point.rest.entity.SearchLog;
import pt.gov.dgt.point.rest.repository.ApiMetricRepository;
import pt.gov.dgt.point.rest.repository.SearchLogRepository;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link AnalyticsService}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("AnalyticsService Tests")
class AnalyticsServiceTest {

    @Mock
    private SearchLogRepository searchLogRepository;

    @Mock
    private ApiMetricRepository apiMetricRepository;

    private AnalyticsService analyticsService;

    private final LocalDateTime startDate = LocalDateTime.of(2026, 1, 1, 0, 0);
    private final LocalDateTime endDate = LocalDateTime.of(2026, 1, 31, 23, 59);

    @BeforeEach
    void setUp() {
        analyticsService = new AnalyticsService(searchLogRepository, apiMetricRepository);
    }

    @Nested
    @DisplayName("getSearchAnalytics")
    class GetSearchAnalyticsTests {

        @Test
        @DisplayName("Should return search analytics with results")
        void shouldReturnSearchAnalyticsWithResults() {
            // Given
            SearchLog log1 = SearchLog.builder()
                    .id(1L)
                    .query("população")
                    .resultsCount(10)
                    .responseTimeMs(150)
                    .timestamp(LocalDateTime.of(2026, 1, 15, 10, 0))
                    .build();

            Page<SearchLog> searchLogPage = new PageImpl<>(List.of(log1));
            when(searchLogRepository.countByTimestampBetween(startDate, endDate)).thenReturn(100L);
            when(searchLogRepository.findAverageResponseTime(startDate, endDate)).thenReturn(175.5);
            when(searchLogRepository.findByTimestampBetween(eq(startDate), eq(endDate), any(Pageable.class)))
                    .thenReturn(searchLogPage);

            // When
            SearchAnalyticsDto result = analyticsService.getSearchAnalytics(startDate, endDate, 10);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getTotalSearches()).isEqualTo(100L);
            assertThat(result.getAvgResponseTime()).isEqualTo(175.5);
            assertThat(result.getSearches()).hasSize(1);
            assertThat(result.getSearches().get(0).getQuery()).isEqualTo("população");
            assertThat(result.getSearches().get(0).getResultsCount()).isEqualTo(10);
            assertThat(result.getSearches().get(0).getResponseTimeMs()).isEqualTo(150);
        }

        @Test
        @DisplayName("Should handle null average response time")
        void shouldHandleNullAverageResponseTime() {
            // Given
            when(searchLogRepository.countByTimestampBetween(startDate, endDate)).thenReturn(0L);
            when(searchLogRepository.findAverageResponseTime(startDate, endDate)).thenReturn(null);
            when(searchLogRepository.findByTimestampBetween(eq(startDate), eq(endDate), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(Collections.emptyList()));

            // When
            SearchAnalyticsDto result = analyticsService.getSearchAnalytics(startDate, endDate, 10);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getAvgResponseTime()).isEqualTo(0.0);
        }

        @Test
        @DisplayName("Should return empty searches when no data")
        void shouldReturnEmptySearchesWhenNoData() {
            // Given
            when(searchLogRepository.countByTimestampBetween(startDate, endDate)).thenReturn(0L);
            when(searchLogRepository.findAverageResponseTime(startDate, endDate)).thenReturn(null);
            when(searchLogRepository.findByTimestampBetween(eq(startDate), eq(endDate), any(Pageable.class)))
                    .thenReturn(new PageImpl<>(Collections.emptyList()));

            // When
            SearchAnalyticsDto result = analyticsService.getSearchAnalytics(startDate, endDate, 10);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getTotalSearches()).isEqualTo(0L);
            assertThat(result.getSearches()).isEmpty();
        }
    }

    @Nested
    @DisplayName("getTopQueries")
    class GetTopQueriesTests {

        @Test
        @DisplayName("Should return top queries")
        void shouldReturnTopQueries() {
            // Given
            Object[] query1 = new Object[]{"população", 50L, 120.5};
            Object[] query2 = new Object[]{"dados", 30L, 95.0};
            when(searchLogRepository.findTopQueries(startDate, endDate, 5)).thenReturn(List.of(query1, query2));

            // When
            List<TopQueryDto> result = analyticsService.getTopQueries(startDate, endDate, 5);

            // Then
            assertThat(result).hasSize(2);
            assertThat(result.get(0).getQuery()).isEqualTo("população");
            assertThat(result.get(0).getCount()).isEqualTo(50L);
            assertThat(result.get(0).getAvgResponseTime()).isEqualTo(120.5);
            assertThat(result.get(1).getQuery()).isEqualTo("dados");
            assertThat(result.get(1).getCount()).isEqualTo(30L);
            assertThat(result.get(1).getAvgResponseTime()).isEqualTo(95.0);
        }

        @Test
        @DisplayName("Should handle null average response time in top queries")
        void shouldHandleNullAvgResponseTimeInTopQueries() {
            // Given
            Object[] query1 = new Object[]{"população", 50L, null};
            when(searchLogRepository.findTopQueries(startDate, endDate, 5)).thenReturn(Collections.singletonList(query1));

            // When
            List<TopQueryDto> result = analyticsService.getTopQueries(startDate, endDate, 5);

            // Then
            assertThat(result).hasSize(1);
            assertThat(result.get(0).getAvgResponseTime()).isEqualTo(0.0);
        }

        @Test
        @DisplayName("Should return empty list when no queries")
        void shouldReturnEmptyListWhenNoQueries() {
            // Given
            when(searchLogRepository.findTopQueries(startDate, endDate, 5)).thenReturn(Collections.emptyList());

            // When
            List<TopQueryDto> result = analyticsService.getTopQueries(startDate, endDate, 5);

            // Then
            assertThat(result).isEmpty();
        }
    }

    @Nested
    @DisplayName("getPerformanceMetrics")
    class GetPerformanceMetricsTests {

        @Test
        @DisplayName("Should return performance metrics with endpoints")
        void shouldReturnPerformanceMetricsWithEndpoints() {
            // Given
            Object[] stat1 = new Object[]{"/api/catalog/search", 1000L, 200.5, 50.0, 500.0, 0.05};
            Object[] stat2 = new Object[]{"/api/search", 500L, 125.0, 80.0, 600.0, 0.02};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(1500L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(150.0);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(0.04);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(List.of(stat1, stat2));

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate, null, "avgResponseTime", "desc", false);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getOverall()).isNotNull();
            assertThat(result.getOverall().getTotalRequests()).isEqualTo(1500L);
            assertThat(result.getOverall().getAvgResponseTime()).isEqualTo(150.0);
            assertThat(result.getOverall().getErrorRate()).isEqualTo(0.04);
            assertThat(result.getEndpoints()).hasSize(2);
            assertThat(result.getEndpoints().get(0).getEndpoint()).isEqualTo("/api/catalog/search");
            assertThat(result.getEndpoints().get(0).getTotalRequests()).isEqualTo(1000L);
            assertThat(result.getEndpoints().get(0).getAvgResponseTime()).isEqualTo(200.5);
            assertThat(result.getEndpoints().get(0).getMinResponseTime()).isEqualTo(50.0);
            assertThat(result.getEndpoints().get(0).getMaxResponseTime()).isEqualTo(500.0);
            assertThat(result.getEndpoints().get(0).getErrorRate()).isEqualTo(0.05);
        }

        @Test
        @DisplayName("Should handle null average response time")
        void shouldHandleNullAvgResponseTime() {
            // Given
            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(0L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(null);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(null);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(Collections.emptyList());

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate);

            // Then
            assertThat(result).isNotNull();
            assertThat(result.getOverall().getAvgResponseTime()).isEqualTo(0.0);
            assertThat(result.getOverall().getErrorRate()).isEqualTo(0.0);
            assertThat(result.getEndpoints()).isEmpty();
        }

        @Test
        @DisplayName("Should filter out admin endpoints by default")
        void shouldFilterOutAdminEndpointsByDefault() {
            // Given
            Object[] adminStat = new Object[]{"/api/admin/catalog", 100L, 50.0, 20.0, 200.0, 0.01};
            Object[] publicStat = new Object[]{"/api/catalog/search", 500L, 125.5, 50.0, 500.0, 0.05};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(600L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(100.0);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(0.03);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(List.of(adminStat, publicStat));

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate, null, "avgResponseTime", "desc", false);

            // Then
            assertThat(result.getEndpoints()).hasSize(1);
            assertThat(result.getEndpoints().get(0).getEndpoint()).isEqualTo("/api/catalog/search");
        }

        @Test
        @DisplayName("Should include admin endpoints when includeAdmin is true")
        void shouldIncludeAdminEndpointsWhenFlagIsTrue() {
            // Given
            Object[] adminStat = new Object[]{"/api/admin/catalog", 100L, 50.0, 20.0, 200.0, 0.01};
            Object[] publicStat = new Object[]{"/api/catalog/search", 500L, 125.5, 50.0, 500.0, 0.05};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(600L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(100.0);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(0.03);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(List.of(adminStat, publicStat));

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate, null, "avgResponseTime", "desc", true);

            // Then
            assertThat(result.getEndpoints()).hasSize(2);
        }

        @Test
        @DisplayName("Should filter endpoints by endpoint filter")
        void shouldFilterEndpointsByEndpointFilter() {
            // Given
            Object[] stat1 = new Object[]{"/api/catalog/search", 500L, 125.5, 50.0, 500.0, 0.05};
            Object[] stat2 = new Object[]{"/api/search", 300L, 200.0, 80.0, 600.0, 0.02};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(800L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(150.0);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(0.04);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(List.of(stat1, stat2));

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate, "catalog", "avgResponseTime", "desc", false);

            // Then
            assertThat(result.getEndpoints()).hasSize(1);
            assertThat(result.getEndpoints().get(0).getEndpoint()).isEqualTo("/api/catalog/search");
        }

        @Test
        @DisplayName("Should sort endpoints by totalRequests ascending")
        void shouldSortEndpointsByTotalRequestsAscending() {
            // Given
            Object[] stat1 = new Object[]{"/api/catalog/search", 500L, 125.5, 50.0, 500.0, 0.05};
            Object[] stat2 = new Object[]{"/api/search", 300L, 200.0, 80.0, 600.0, 0.02};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(800L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(150.0);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(0.04);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(List.of(stat1, stat2));

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate, null, "totalRequests", "asc", false);

            // Then
            assertThat(result.getEndpoints()).hasSize(2);
            assertThat(result.getEndpoints().get(0).getTotalRequests()).isLessThan(
                    result.getEndpoints().get(1).getTotalRequests());
        }

        @Test
        @DisplayName("Should sort endpoints by errorRate descending")
        void shouldSortEndpointsByErrorRateDescending() {
            // Given
            Object[] stat1 = new Object[]{"/api/catalog/search", 500L, 125.5, 50.0, 500.0, 0.05};
            Object[] stat2 = new Object[]{"/api/search", 300L, 200.0, 80.0, 600.0, 0.02};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(800L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(150.0);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(0.04);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(List.of(stat1, stat2));

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate, null, "errorRate", "desc", false);

            // Then
            assertThat(result.getEndpoints()).hasSize(2);
            assertThat(result.getEndpoints().get(0).getErrorRate()).isGreaterThan(
                    result.getEndpoints().get(1).getErrorRate());
        }

        @Test
        @DisplayName("Should handle null values in endpoint statistics")
        void shouldHandleNullValuesInEndpointStatistics() {
            // Given
            Object[] stat = new Object[]{"/api/catalog/search", 100L, null, null, null, null};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(100L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(null);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(null);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(Collections.singletonList(stat));

            // When
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate);

            // Then
            assertThat(result.getEndpoints()).hasSize(1);
            assertThat(result.getEndpoints().get(0).getAvgResponseTime()).isEqualTo(0.0);
            assertThat(result.getEndpoints().get(0).getMinResponseTime()).isEqualTo(0.0);
            assertThat(result.getEndpoints().get(0).getMaxResponseTime()).isEqualTo(0.0);
            assertThat(result.getEndpoints().get(0).getErrorRate()).isEqualTo(0.0);
        }

        @Test
        @DisplayName("Should default sort to avgResponseTime desc when null sortBy")
        void shouldDefaultSortToAvgResponseTimeDesc() {
            // Given
            Object[] stat1 = new Object[]{"/api/catalog/search", 500L, 125.5, 50.0, 500.0, 0.05};
            Object[] stat2 = new Object[]{"/api/search", 300L, 200.0, 80.0, 600.0, 0.02};

            when(apiMetricRepository.countByTimestampBetween(startDate, endDate)).thenReturn(800L);
            when(apiMetricRepository.findAverageResponseTime(startDate, endDate)).thenReturn(150.0);
            when(apiMetricRepository.findErrorRate(startDate, endDate)).thenReturn(0.04);
            when(apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate)).thenReturn(List.of(stat1, stat2));

            // When - null sortBy and sortOrder
            PerformanceMetricsDto result = analyticsService.getPerformanceMetrics(startDate, endDate, null, null, null, false);

            // Then - should default to avgResponseTime desc
            assertThat(result.getEndpoints()).hasSize(2);
            assertThat(result.getEndpoints().get(0).getAvgResponseTime()).isGreaterThan(
                    result.getEndpoints().get(1).getAvgResponseTime());
        }
    }
}