package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.GeoDistributionDto;
import pt.gov.dgt.point.rest.dto.PerformanceMetricsDto;
import pt.gov.dgt.point.rest.dto.SearchAnalyticsDto;
import pt.gov.dgt.point.rest.dto.TopQueryDto;
import pt.gov.dgt.point.rest.service.AnalyticsService;
import pt.gov.dgt.point.rest.service.GeoAnalyticsService;

import java.time.LocalDateTime;
import java.util.List;

/**
 * REST controller for admin analytics endpoints.
 * Provides search analytics, performance metrics, and top queries.
 */
@RestController
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EDITOR', 'ROLE_VIEWER')")
public class AdminAnalyticsController {

    private final AnalyticsService analyticsService;
    private final GeoAnalyticsService geoAnalyticsService;

    /**
     * Get search analytics.
     *
     * @param startDate start date (default: 7 days ago)
     * @param endDate end date (default: now)
     * @param limit maximum number of search logs to return (default: 100)
     * @return search analytics
     */
    @GetMapping("/searches")
    public ResponseEntity<SearchAnalyticsDto> getSearchAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "100") int limit
    ) {
        // Default to last 7 days if not specified
        if (startDate == null) {
            startDate = LocalDateTime.now().minusDays(7);
        }
        if (endDate == null) {
            endDate = LocalDateTime.now();
        }

        log.info("Getting search analytics from {} to {}", startDate, endDate);
        SearchAnalyticsDto analytics = analyticsService.getSearchAnalytics(startDate, endDate, limit);
        return ResponseEntity.ok(analytics);
    }

    /**
     * Get top N most searched queries.
     *
     * @param startDate start date (default: 7 days ago)
     * @param endDate end date (default: now)
     * @param limit maximum number of queries to return (default: 10)
     * @return list of top queries
     */
    @GetMapping("/top-queries")
    public ResponseEntity<List<TopQueryDto>> getTopQueries(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "10") int limit
    ) {
        // Default to last 7 days if not specified
        if (startDate == null) {
            startDate = LocalDateTime.now().minusDays(7);
        }
        if (endDate == null) {
            endDate = LocalDateTime.now();
        }

        log.info("Getting top {} queries from {} to {}", limit, startDate, endDate);
        List<TopQueryDto> topQueries = analyticsService.getTopQueries(startDate, endDate, limit);
        return ResponseEntity.ok(topQueries);
    }

    /**
     * Get API performance metrics with filtering and sorting.
     *
     * @param startDate start date (default: 7 days ago)
     * @param endDate end date (default: now)
     * @param endpoint optional endpoint filter (substring match, case-insensitive)
     * @param sortBy field to sort by: endpoint, totalRequests, avgResponseTime, minResponseTime, maxResponseTime, errorRate (default: avgResponseTime)
     * @param sortOrder sort order: asc or desc (default: desc)
     * @param includeAdmin include /api/admin/ endpoints (default: false)
     * @return performance metrics
     */
    @GetMapping("/performance")
    public ResponseEntity<PerformanceMetricsDto> getPerformanceMetrics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(required = false) String endpoint,
            @RequestParam(required = false, defaultValue = "avgResponseTime") String sortBy,
            @RequestParam(required = false, defaultValue = "desc") String sortOrder,
            @RequestParam(required = false, defaultValue = "false") boolean includeAdmin
    ) {
        // Default to last 7 days if not specified
        if (startDate == null) {
            startDate = LocalDateTime.now().minusDays(7);
        }
        if (endDate == null) {
            endDate = LocalDateTime.now();
        }

        log.info("Getting performance metrics from {} to {} (endpoint: {}, sortBy: {}, sortOrder: {}, includeAdmin: {})",
                startDate, endDate, endpoint, sortBy, sortOrder, includeAdmin);
        PerformanceMetricsDto metrics = analyticsService.getPerformanceMetrics(
                startDate, endDate, endpoint, sortBy, sortOrder, includeAdmin);
        return ResponseEntity.ok(metrics);
    }

    /**
     * Get geographic distribution of searches.
     *
     * @param startDate start date (default: 7 days ago)
     * @param endDate end date (default: now)
     * @param topN number of top results to return for each category (default: 10)
     * @return geographic distribution statistics
     */
    @GetMapping("/geo-distribution")
    public ResponseEntity<GeoDistributionDto> getGeoDistribution(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "10") int topN
    ) {
        // Default to last 7 days if not specified
        if (startDate == null) {
            startDate = LocalDateTime.now().minusDays(7);
        }
        if (endDate == null) {
            endDate = LocalDateTime.now();
        }

        log.info("Getting geo distribution from {} to {}, top {}", startDate, endDate, topN);
        GeoDistributionDto geoDistribution = geoAnalyticsService.getGeoDistribution(startDate, endDate, topN);
        return ResponseEntity.ok(geoDistribution);
    }
}

