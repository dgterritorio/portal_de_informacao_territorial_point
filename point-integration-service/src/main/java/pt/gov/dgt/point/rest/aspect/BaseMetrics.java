package pt.gov.dgt.point.rest.aspect;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Collections;
import lombok.extern.slf4j.Slf4j;

@Slf4j
public class BaseMetrics {

  public static final String CF_CONNECTING_IP = "cf-connecting-ip";
  public static final String X_FORWARDED_FOR = "X-Forwarded-For";
  public static final String X_REAL_IP = "X-Real-IP";
  public static final String UNKNOWN = "unknown";

  /**
   * Extract client IP address from request Handles X-Forwarded-For header for proxied requests
   */
  protected String getClientIpAddress(HttpServletRequest request) {
    // first we check for Cloudflare header
    String cfConnectingIp = request.getHeader(CF_CONNECTING_IP);
    if (cfConnectingIp != null && !cfConnectingIp.isEmpty()) {
      return cfConnectingIp;
    }

    String xForwardedFor = request.getHeader(X_FORWARDED_FOR);
    if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
      // X-Forwarded-For can contain multiple IPs, take the first one
      return xForwardedFor.split(",")[0].trim();
    }

    String xRealIp = request.getHeader(X_REAL_IP);
    if (xRealIp != null && !xRealIp.isEmpty()) {
      return xRealIp;
    }

    // fallback to remote address
    return request.getRemoteAddr();
  }

  protected void logRequestDetails(HttpServletRequest request) {
    log.debug("=== Request Details ===");
    log.debug("Method: {}", request.getMethod());
    log.debug("URI: {}", request.getRequestURI());
    log.debug("Query String: {}", request.getQueryString());
    log.debug("Remote Address: {}", request.getRemoteAddr());

    // Log headers
    log.debug("Headers:");
    Collections.list(request.getHeaderNames()).forEach(headerName ->
        log.debug("  {}: {}", headerName, request.getHeader(headerName))
    );

    // Log parameters
    log.debug("Parameters:");
    request.getParameterMap().forEach((key, values) ->
        log.debug("  {}: {}", key, String.join(", ", values))
    );
  }
}
