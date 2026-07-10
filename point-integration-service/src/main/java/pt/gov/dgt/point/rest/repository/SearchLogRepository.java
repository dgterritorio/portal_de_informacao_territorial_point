package pt.gov.dgt.point.rest.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pt.gov.dgt.point.rest.entity.SearchLog;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for SearchLog entity operations. Provides database access for search analytics and metrics.
 */
@Repository
public interface SearchLogRepository extends JpaRepository<SearchLog, Long> {

  /**
   * Find search logs within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @param pageable  pagination information
   * @return page of search logs
   */
  Page<SearchLog> findByTimestampBetween(LocalDateTime startDate, LocalDateTime endDate, Pageable pageable);

  /**
   * Get top N most searched queries within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @param limit     maximum number of results
   * @return list of query strings with their counts
   */
  @Query("""
      SELECT s.query, COUNT(s) as count, AVG(s.responseTimeMs) as avgResponseTime
      FROM SearchLog s
      WHERE s.timestamp BETWEEN :startDate AND :endDate
      GROUP BY s.query
      ORDER BY count DESC
      LIMIT :limit
      """)
  List<Object[]> findTopQueries(
      @Param("startDate") LocalDateTime startDate,
      @Param("endDate") LocalDateTime endDate,
      @Param("limit") int limit
  );

  /**
   * Count total searches within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @return total number of searches
   */
  long countByTimestampBetween(LocalDateTime startDate, LocalDateTime endDate);

  /**
   * Calculate average response time within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @return average response time in milliseconds
   */
  @Query("SELECT AVG(s.responseTimeMs) FROM SearchLog s WHERE s.timestamp BETWEEN :startDate AND :endDate")
  Double findAverageResponseTime(
      @Param("startDate") LocalDateTime startDate,
      @Param("endDate") LocalDateTime endDate
  );

  /**
   * Count searches by country within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @return list of [country, count] pairs ordered by count descending
   */
  @Query("""
      SELECT s.country, COUNT(s) as count
      FROM SearchLog s
      WHERE s.timestamp BETWEEN :startDate AND :endDate
      AND s.country IS NOT NULL
      GROUP BY s.country
      ORDER BY count DESC
      """)
  List<Object[]> countByCountry(
      @Param("startDate") LocalDateTime startDate,
      @Param("endDate") LocalDateTime endDate
  );

  /**
   * Count searches by region within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @return list of [region, country, count] pairs ordered by count descending
   */
  @Query("""
      SELECT s.region, s.country, COUNT(s) as count
      FROM SearchLog s
      WHERE s.timestamp BETWEEN :startDate AND :endDate
      AND s.region IS NOT NULL
      GROUP BY s.region, s.country
      ORDER BY count DESC
      """)
  List<Object[]> countByRegion(
      @Param("startDate") LocalDateTime startDate,
      @Param("endDate") LocalDateTime endDate
  );

  /**
   * Count searches by city within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @return list of [city, region, country, count] pairs ordered by count descending
   */
  @Query("""
      SELECT s.city, s.region, s.country, COUNT(s) as count
      FROM SearchLog s
      WHERE s.timestamp BETWEEN :startDate AND :endDate
      AND s.city IS NOT NULL
      GROUP BY s.city, s.region, s.country
      ORDER BY count DESC
      """)
  List<Object[]> countByCity(
      @Param("startDate") LocalDateTime startDate,
      @Param("endDate") LocalDateTime endDate
  );

  /**
   * Get top N countries by search count within a date range.
   *
   * @param startDate start of the date range
   * @param endDate   end of the date range
   * @param limit     maximum number of results
   * @return list of [country, count] pairs
   */
  @Query("""
      SELECT s.country, COUNT(s) as count
      FROM SearchLog s
      WHERE s.timestamp BETWEEN :startDate AND :endDate
      AND s.country IS NOT NULL
      GROUP BY s.country
      ORDER BY count DESC
      LIMIT :limit
      """)
  List<Object[]> findTopCountries(
      @Param("startDate") LocalDateTime startDate,
      @Param("endDate") LocalDateTime endDate,
      @Param("limit") int limit
  );

}

