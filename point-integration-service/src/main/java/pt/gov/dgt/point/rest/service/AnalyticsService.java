package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.dto.PerformanceMetricsDto;
import pt.gov.dgt.point.rest.dto.SearchAnalyticsDto;
import pt.gov.dgt.point.rest.dto.TopQueryDto;
import pt.gov.dgt.point.rest.entity.SearchLog;
import pt.gov.dgt.point.rest.repository.ApiMetricRepository;
import pt.gov.dgt.point.rest.repository.SearchLogRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * Service for analytics operations.
 * Provides search analytics, performance metrics, and top queries.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AnalyticsService {

    private final SearchLogRepository searchLogRepository;
    private final ApiMetricRepository apiMetricRepository;
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ISO_DATE_TIME;

    /**
     * Get search analytics for a date range.
     *
     * @param startDate start date
     * @param endDate end date
     * @param limit maximum number of search logs to return
     * @return search analytics
     */
    public SearchAnalyticsDto getSearchAnalytics(LocalDateTime startDate, LocalDateTime endDate, int limit) {
        log.info("Getting search analytics from {} to {}", startDate, endDate);

        // Get total searches
        long totalSearches = searchLogRepository.countByTimestampBetween(startDate, endDate);

        // Get average response time
        Double avgResponseTime = searchLogRepository.findAverageResponseTime(startDate, endDate);
        if (avgResponseTime == null) {
            avgResponseTime = 0.0;
        }

        // Get recent searches
        Pageable pageable = PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "timestamp"));
        Page<SearchLog> searchLogsPage = searchLogRepository.findByTimestampBetween(startDate, endDate, pageable);

        List<SearchAnalyticsDto.SearchLogDto> searches = searchLogsPage.getContent().stream()
                .map(log -> SearchAnalyticsDto.SearchLogDto.builder()
                        .id(log.getId())
                        .query(log.getQuery())
                        .resultsCount(log.getResultsCount())
                        .responseTimeMs(log.getResponseTimeMs())
                        .timestamp(log.getTimestamp().format(FORMATTER))
                        .build())
                .toList();

        return SearchAnalyticsDto.builder()
                .totalSearches(totalSearches)
                .avgResponseTime(avgResponseTime)
                .searches(searches)
                .build();
    }

    /**
     * Get top N most searched queries.
     *
     * @param startDate start date
     * @param endDate end date
     * @param limit maximum number of queries to return
     * @return list of top queries
     */
    public List<TopQueryDto> getTopQueries(LocalDateTime startDate, LocalDateTime endDate, int limit) {
        log.info("Getting top {} queries from {} to {}", limit, startDate, endDate);

        List<Object[]> results = searchLogRepository.findTopQueries(startDate, endDate, limit);

        List<TopQueryDto> topQueries = new ArrayList<>();
        for (Object[] result : results) {
            TopQueryDto dto = TopQueryDto.builder()
                    .query((String) result[0])
                    .count(((Number) result[1]).longValue())
                    .avgResponseTime(result[2] != null ? ((Number) result[2]).doubleValue() : 0.0)
                    .build();
            topQueries.add(dto);
        }

        return topQueries;
    }

    /**
     * Get API performance metrics.
     *
     * @param startDate start date
     * @param endDate end date
     * @return performance metrics
     */
    public PerformanceMetricsDto getPerformanceMetrics(LocalDateTime startDate, LocalDateTime endDate) {
        return getPerformanceMetrics(startDate, endDate, null, "avgResponseTime", "desc", false);
    }

    /**
     * Get API performance metrics with filtering and sorting.
     *
     * @param startDate start date
     * @param endDate end date
     * @param endpointFilter optional endpoint filter (substring match)
     * @param sortBy field to sort by (endpoint, totalRequests, avgResponseTime, errorRate)
     * @param sortOrder sort order (asc or desc)
     * @param includeAdmin include /api/admin/ endpoints (default: false)
     * @return performance metrics
     */
    public PerformanceMetricsDto getPerformanceMetrics(
            LocalDateTime startDate,
            LocalDateTime endDate,
            String endpointFilter,
            String sortBy,
            String sortOrder,
            boolean includeAdmin
    ) {
        log.info("Getting performance metrics from {} to {} (filter: {}, sortBy: {}, sortOrder: {}, includeAdmin: {})",
                startDate, endDate, endpointFilter, sortBy, sortOrder, includeAdmin);

        // Get overall metrics
        long totalRequests = apiMetricRepository.countByTimestampBetween(startDate, endDate);
        Double avgResponseTime = apiMetricRepository.findAverageResponseTime(startDate, endDate);
        Double errorRate = apiMetricRepository.findErrorRate(startDate, endDate);

        if (avgResponseTime == null) {
            avgResponseTime = 0.0;
        }
        if (errorRate == null) {
            errorRate = 0.0;
        }

        PerformanceMetricsDto.OverallMetrics overall = PerformanceMetricsDto.OverallMetrics.builder()
                .totalRequests(totalRequests)
                .avgResponseTime(avgResponseTime)
                .errorRate(errorRate)
                .build();

        // Get endpoint-specific metrics
        List<Object[]> endpointStats = apiMetricRepository.findEndpointStatisticsUnsorted(startDate, endDate);
        List<PerformanceMetricsDto.EndpointMetrics> endpoints = new ArrayList<>();

        for (Object[] stat : endpointStats) {
            String endpoint = (String) stat[0];

            // Hide /api/admin/ endpoints by default
            if (!includeAdmin && endpoint.startsWith("/api/admin/")) {
                continue;
            }

            // Apply endpoint filter if specified
            if (endpointFilter != null && !endpointFilter.isBlank() &&
                !endpoint.toLowerCase().contains(endpointFilter.toLowerCase())) {
                continue;
            }

            PerformanceMetricsDto.EndpointMetrics endpointMetric = PerformanceMetricsDto.EndpointMetrics.builder()
                    .endpoint(endpoint)
                    .totalRequests(((Number) stat[1]).longValue())
                    .avgResponseTime(stat[2] != null ? ((Number) stat[2]).doubleValue() : 0.0)
                    .minResponseTime(stat[3] != null ? ((Number) stat[3]).doubleValue() : 0.0)
                    .maxResponseTime(stat[4] != null ? ((Number) stat[4]).doubleValue() : 0.0)
                    .errorRate(stat[5] != null ? ((Number) stat[5]).doubleValue() : 0.0)
                    .build();
            endpoints.add(endpointMetric);
        }

        // Apply sorting
        sortEndpoints(endpoints, sortBy, sortOrder);

        return PerformanceMetricsDto.builder()
                .overall(overall)
                .endpoints(endpoints)
                .build();
    }

    /**
     * Sort endpoint metrics by specified field and order.
     */
    private void sortEndpoints(List<PerformanceMetricsDto.EndpointMetrics> endpoints, String sortBy, String sortOrder) {
        if (sortBy == null || sortBy.isBlank()) {
            sortBy = "avgResponseTime";
        }
        if (sortOrder == null || sortOrder.isBlank()) {
            sortOrder = "desc";
        }

        final String finalSortBy = sortBy.toLowerCase();
        final boolean ascending = "asc".equalsIgnoreCase(sortOrder);

        endpoints.sort((a, b) -> {
            int comparison = switch (finalSortBy) {
                case "endpoint" -> a.getEndpoint().compareTo(b.getEndpoint());
                case "totalrequests" -> Long.compare(a.getTotalRequests(), b.getTotalRequests());
                case "avgresponsetime" -> Double.compare(a.getAvgResponseTime(), b.getAvgResponseTime());
                case "minresponsetime" -> Double.compare(a.getMinResponseTime(), b.getMinResponseTime());
                case "maxresponsetime" -> Double.compare(a.getMaxResponseTime(), b.getMaxResponseTime());
                case "errorrate" -> Double.compare(a.getErrorRate(), b.getErrorRate());
                default -> Double.compare(a.getAvgResponseTime(), b.getAvgResponseTime());
            };
            return ascending ? comparison : -comparison;
        });
    }
}

