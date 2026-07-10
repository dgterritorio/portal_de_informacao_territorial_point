package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.dto.GeoLocationDto;
import pt.gov.dgt.point.rest.entity.SearchLog;
import pt.gov.dgt.point.rest.repository.SearchLogRepository;

/**
 * Service for logging search queries. Provides asynchronous logging to avoid impacting search performance.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class SearchLogService {

  private final SearchLogRepository searchLogRepository;
  private final GeoLocationService geoLocationService;

  /**
   * Log a search query asynchronously.
   *
   * @param query          the search query
   * @param resultsCount   number of results returned
   * @param responseTimeMs response time in milliseconds
   * @param cacheHit       whether the result was served from cache
   * @param ipAddress      client IP address
   * @param userAgent      client user agent
   */
  @Async
  public void logSearch(
      String query,
      Integer resultsCount,
      Integer responseTimeMs,
      String ipAddress,
      String userAgent
  ) {
    try {
      SearchLog.SearchLogBuilder builder = SearchLog.builder()
          .query(query)
          .resultsCount(resultsCount)
          .responseTimeMs(responseTimeMs)
          .ipAddress(ipAddress)
          .userAgent(userAgent);

      // Add geolocation data if available
      GeoLocationDto geoLocation = geoLocationService.getLocation(ipAddress);
      if (geoLocation != null) {
        builder.country(geoLocation.getCountry())
               .region(geoLocation.getRegion())
               .city(geoLocation.getCity())
               .latitude(geoLocation.getLatitude())
               .longitude(geoLocation.getLongitude());
        log.debug("Geolocation added: country='{}', city='{}'",
            geoLocation.getCountry(), geoLocation.getCity());
      }

      searchLogRepository.save(builder.build());
      log.debug("Search logged: query='{}', results={}, time={}ms",
          query, resultsCount, responseTimeMs);
    } catch (Exception e) {
      log.error("Failed to log search: {}", e.getMessage());
    }
  }

  /**
   * Log a failed search query.
   *
   * @param query          the search query
   * @param errorMessage   error message
   * @param responseTimeMs response time in milliseconds
   * @param ipAddress      client IP address
   * @param userAgent      client user agent
   */
  @Async
  public void logSearchError(
      String query,
      String errorMessage,
      Integer responseTimeMs,
      String ipAddress,
      String userAgent
  ) {
    try {
      SearchLog.SearchLogBuilder builder = SearchLog.builder()
          .query(query)
          .resultsCount(0)
          .responseTimeMs(responseTimeMs)
          .cacheHit(false)
          .ipAddress(ipAddress)
          .userAgent(userAgent)
          .errorMessage(errorMessage);

      // Add geolocation data if available
      GeoLocationDto geoLocation = geoLocationService.getLocation(ipAddress);
      if (geoLocation != null) {
        builder.country(geoLocation.getCountry())
               .region(geoLocation.getRegion())
               .city(geoLocation.getCity())
               .latitude(geoLocation.getLatitude())
               .longitude(geoLocation.getLongitude());
      }

      searchLogRepository.save(builder.build());
      log.debug("Search error logged: query='{}', error='{}'", query, errorMessage);
    } catch (Exception e) {
      log.error("Failed to log search error: {}", e.getMessage());
    }
  }
}

