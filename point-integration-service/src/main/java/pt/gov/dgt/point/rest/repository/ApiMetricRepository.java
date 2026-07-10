package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.ApiMetric;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for ApiMetric entity operations.
 * Provides database access for API performance metrics and monitoring.
 */
@Repository
public interface ApiMetricRepository extends JpaRepository<ApiMetric, Long> {

    /**
     * Find API metrics within a date range.
     *
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @param pageable pagination information
     * @return page of API metrics
     */
    Page<ApiMetric> findByTimestampBetween(LocalDateTime startDate, LocalDateTime endDate, Pageable pageable);

    /**
     * Find metrics for a specific endpoint within a date range.
     *
     * @param endpoint the API endpoint
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @param pageable pagination information
     * @return page of API metrics
     */
    Page<ApiMetric> findByEndpointAndTimestampBetween(
        String endpoint,
        LocalDateTime startDate,
        LocalDateTime endDate,
        Pageable pageable
    );

    /**
     * Get performance statistics grouped by endpoint.
     *
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @return list of endpoint statistics
     */
    @Query("""
        SELECT m.endpoint,
               COUNT(m) as totalRequests,
               AVG(m.responseTimeMs) as avgResponseTime,
               MIN(m.responseTimeMs) as minResponseTime,
               MAX(m.responseTimeMs) as maxResponseTime,
               CAST(SUM(CASE WHEN m.statusCode >= 400 THEN 1 ELSE 0 END) AS double) / COUNT(m) as errorRate
        FROM ApiMetric m
        WHERE m.timestamp BETWEEN :startDate AND :endDate
        GROUP BY m.endpoint
        ORDER BY totalRequests DESC
        """)
    List<Object[]> findEndpointStatistics(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );

    /**
     * Get endpoint statistics without sorting (for custom sorting in service layer).
     *
     * @param startDate start date
     * @param endDate end date
     * @return list of endpoint statistics
     */
    @Query("""
        SELECT m.endpoint,
               COUNT(m) as totalRequests,
               AVG(m.responseTimeMs) as avgResponseTime,
               MIN(m.responseTimeMs) as minResponseTime,
               MAX(m.responseTimeMs) as maxResponseTime,
               CAST(SUM(CASE WHEN m.statusCode >= 400 THEN 1 ELSE 0 END) AS double) / COUNT(m) as errorRate
        FROM ApiMetric m
        WHERE m.timestamp BETWEEN :startDate AND :endDate
        GROUP BY m.endpoint
        """)
    List<Object[]> findEndpointStatisticsUnsorted(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );

    /**
     * Calculate overall average response time.
     *
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @return average response time in milliseconds
     */
    @Query("SELECT AVG(m.responseTimeMs) FROM ApiMetric m WHERE m.timestamp BETWEEN :startDate AND :endDate")
    Double findAverageResponseTime(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );

    /**
     * Calculate overall error rate.
     *
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @return error rate as a decimal (0.0 to 1.0)
     */
    @Query("""
        SELECT CAST(SUM(CASE WHEN m.statusCode >= 400 THEN 1 ELSE 0 END) AS double) / COUNT(m)
        FROM ApiMetric m
        WHERE m.timestamp BETWEEN :startDate AND :endDate
        """)
    Double findErrorRate(
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );

    /**
     * Count total API requests within a date range.
     *
     * @param startDate start of the date range
     * @param endDate end of the date range
     * @return total number of requests
     */
    long countByTimestampBetween(LocalDateTime startDate, LocalDateTime endDate);
}

