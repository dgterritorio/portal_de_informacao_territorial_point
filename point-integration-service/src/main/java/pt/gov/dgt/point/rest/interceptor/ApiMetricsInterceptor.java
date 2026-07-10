package pt.gov.dgt.point.rest.interceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import pt.gov.dgt.point.rest.service.ApiMetricService;

/**
 * Interceptor for logging API metrics.
 * Captures request/response information for all API endpoints.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ApiMetricsInterceptor implements HandlerInterceptor {

    private final ApiMetricService apiMetricService;
    private static final String START_TIME_ATTRIBUTE = "startTime";

    @Override
    public boolean preHandle(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull Object handler
    ) {
        // Record start time
        request.setAttribute(START_TIME_ATTRIBUTE, System.currentTimeMillis());
        return true;
    }

    @Override
    public void afterCompletion(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull Object handler,
            Exception ex
    ) {
        // Calculate response time
        Long startTime = (Long) request.getAttribute(START_TIME_ATTRIBUTE);
        if (startTime == null) {
            return;
        }
        
        long responseTime = System.currentTimeMillis() - startTime;
        
        // Get request details
        String endpoint = request.getRequestURI();
        String method = request.getMethod();
        int statusCode = response.getStatus();
        
        // Skip logging for certain endpoints (health checks, static resources, etc.)
        if (shouldSkipLogging(endpoint)) {
            return;
        }
        
        // Log metric
        if (ex != null) {
            apiMetricService.logApiError(
                    endpoint,
                    method,
                    statusCode,
                    (int) responseTime,
                    ex.getMessage()
            );
        } else {
            apiMetricService.logApiMetric(
                    endpoint,
                    method,
                    statusCode,
                    (int) responseTime
            );
        }
    }

    /**
     * Determine if endpoint should be skipped from logging.
     */
    private boolean shouldSkipLogging(String endpoint) {
        return endpoint.startsWith("/actuator/") ||
               endpoint.startsWith("/static/") ||
               endpoint.startsWith("/favicon.ico") ||
               endpoint.equals("/");
    }
}

