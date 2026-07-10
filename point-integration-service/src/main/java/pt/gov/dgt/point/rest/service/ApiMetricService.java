package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.entity.ApiMetric;
import pt.gov.dgt.point.rest.repository.ApiMetricRepository;

/**
 * Service for logging API metrics.
 * Provides asynchronous logging to avoid impacting API performance.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ApiMetricService {

    private final ApiMetricRepository apiMetricRepository;

    /**
     * Log an API request metric asynchronously.
     *
     * @param endpoint the API endpoint
     * @param method HTTP method
     * @param statusCode HTTP status code
     * @param responseTimeMs response time in milliseconds
     */
    @Async
    public void logApiMetric(
            String endpoint,
            String method,
            Integer statusCode,
            Integer responseTimeMs
    ) {
        try {
            ApiMetric metric = ApiMetric.builder()
                    .endpoint(endpoint)
                    .method(method)
                    .statusCode(statusCode)
                    .responseTimeMs(responseTimeMs)
                    .build();

            apiMetricRepository.save(metric);
            log.debug("API metric logged: {} {} - {}ms (status: {})", 
                    method, endpoint, responseTimeMs, statusCode);
        } catch (Exception e) {
            log.error("Failed to log API metric: {}", e.getMessage());
        }
    }

    /**
     * Log an API request error.
     *
     * @param endpoint the API endpoint
     * @param method HTTP method
     * @param statusCode HTTP status code
     * @param responseTimeMs response time in milliseconds
     * @param errorMessage error message
     */
    @Async
    public void logApiError(
            String endpoint,
            String method,
            Integer statusCode,
            Integer responseTimeMs,
            String errorMessage
    ) {
        try {
            ApiMetric metric = ApiMetric.builder()
                    .endpoint(endpoint)
                    .method(method)
                    .statusCode(statusCode)
                    .responseTimeMs(responseTimeMs)
                    .errorMessage(errorMessage)
                    .build();

            apiMetricRepository.save(metric);
            log.debug("API error logged: {} {} - error: {}", method, endpoint, errorMessage);
        } catch (Exception e) {
            log.error("Failed to log API error: {}", e.getMessage());
        }
    }
}

