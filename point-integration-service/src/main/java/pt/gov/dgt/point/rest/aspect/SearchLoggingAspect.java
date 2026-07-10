package pt.gov.dgt.point.rest.aspect;

import static org.springframework.http.HttpHeaders.USER_AGENT;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import pt.gov.dgt.point.rest.service.SearchLogService;

import java.util.Map;

/**
 * AOP aspect for logging search queries. Automatically logs all search requests to the OGC API.
 */
@Aspect
@Component
@RequiredArgsConstructor
@Slf4j
public class SearchLoggingAspect extends BaseMetrics {

  private final SearchLogService searchLogService;

  /**
   * Around advice for OGC API search endpoint. Logs search query, response time, and results.
   */
  @Around("execution(* pt.gov.dgt.point.rest.controller.SearchApiController.search(..))")
  public Object logSearch(ProceedingJoinPoint joinPoint) throws Throwable {
    long startTime = System.currentTimeMillis();

    // Get request details
    HttpServletRequest request = getHttpServletRequest();
    String ipAddress = getClientIpAddress(request);
    String userAgent = request != null ? request.getHeader(USER_AGENT) : null;

    // Extract query parameter
    String query = extractQueryParameter(joinPoint);

    try {
      // Proceed with the actual method execution
      Object result = joinPoint.proceed();

      // Calculate response time
      long responseTime = System.currentTimeMillis() - startTime;

      // Extract result count
      Integer resultsCount = extractResultsCount(result);

      // Log the search
      searchLogService.logSearch(
          query,
          resultsCount,
          (int) responseTime,
          ipAddress,
          userAgent
      );

      return result;
    } catch (Exception e) {
      // Calculate response time
      long responseTime = System.currentTimeMillis() - startTime;

      // Log the error
      searchLogService.logSearchError(
          query,
          e.getMessage(),
          (int) responseTime,
          ipAddress,
          userAgent
      );

      throw e;
    }
  }

  /**
   * Extract query parameter from method arguments.
   */
  private String extractQueryParameter(ProceedingJoinPoint joinPoint) {
    Object[] args = joinPoint.getArgs();
    if (args.length > 0 && args[0] instanceof String) {
      return (String) args[0];
    }
    return UNKNOWN;
  }

  /**
   * Extract results count from response.
   */
  private Integer extractResultsCount(Object result) {
    if (result instanceof ResponseEntity<?> responseEntity) {
      Object body = responseEntity.getBody();
      if (body instanceof Map<?, ?> map) {
        Object features = map.get("features");
        if (features instanceof java.util.List<?> list) {
          return list.size();
        }
      }
    }
    return null;
  }

  /**
   * Get HTTP servlet request from context.
   */
  private HttpServletRequest getHttpServletRequest() {
    ServletRequestAttributes attributes =
        (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
    return attributes != null ? attributes.getRequest() : null;
  }

}

