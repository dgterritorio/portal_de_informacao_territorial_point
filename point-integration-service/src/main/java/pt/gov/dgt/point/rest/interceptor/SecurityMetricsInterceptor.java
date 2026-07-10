package pt.gov.dgt.point.rest.interceptor;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Collections;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import pt.gov.dgt.point.rest.aspect.BaseMetrics;
import pt.gov.dgt.point.rest.metrics.SecurityMetricsService;

/**
 * Interceptor to capture HTTP metrics for security monitoring
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SecurityMetricsInterceptor extends BaseMetrics implements HandlerInterceptor {

  private final SecurityMetricsService securityMetricsService;

  @Override
  public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
    if (log.isDebugEnabled()) {
      log.debug("SecurityMetricsInterceptor.preHandle");
      logRequestDetails(request);
    }
    // Record HTTP request
    String ipAddress = getClientIpAddress(request);
    String method = request.getMethod();
    String endpoint = request.getRequestURI();

    securityMetricsService.recordHttpRequest(ipAddress, method, endpoint);

    // Store IP in request attribute for later use
    request.setAttribute("clientIp", ipAddress);

    return true;
  }

  @Override
  public void afterCompletion(HttpServletRequest request, HttpServletResponse response,
      Object handler, Exception ex) {
    String ipAddress = (String) request.getAttribute("clientIp");
    String endpoint = request.getRequestURI();
    int statusCode = response.getStatus();

    // Record error responses
    if (statusCode == 401) {
      securityMetricsService.recordHttp401Error(ipAddress, endpoint);
    } else if (statusCode == 403) {
      securityMetricsService.recordHttp403Error(ipAddress, endpoint);
    } else if (statusCode >= 500) {
      String errorMessage = ex != null ? ex.getMessage() : "Internal Server Error";
      securityMetricsService.recordHttp500Error(endpoint, errorMessage);
    }
  }
}

