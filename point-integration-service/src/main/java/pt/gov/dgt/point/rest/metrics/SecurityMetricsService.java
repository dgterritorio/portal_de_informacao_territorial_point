package pt.gov.dgt.point.rest.metrics;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Tag;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Service for tracking security-related metrics Monitors: failed login attempts, suspicious IPs, abnormal traffic, HTTP errors
 */
@Slf4j
@Service
public class SecurityMetricsService {

  private final MeterRegistry meterRegistry;

  // Track request counts per IP for traffic analysis
  private final Map<String, Integer> requestCountsByIp = new ConcurrentHashMap<>();

  // Counters
  private final Counter suspiciousIpCounter;
  private final Counter http500Counter;
  private final Counter http401Counter;
  private final Counter http403Counter;

  public SecurityMetricsService(MeterRegistry meterRegistry) {
    this.meterRegistry = meterRegistry;

    this.suspiciousIpCounter = Counter.builder("security.ip.suspicious")
        .description("Number of requests from suspicious IPs")
        .register(meterRegistry);

    this.http500Counter = Counter.builder("security.http.error.500")
        .description("Number of HTTP 500 errors")
        .register(meterRegistry);

    this.http401Counter = Counter.builder("security.http.error.401")
        .description("Number of HTTP 401 Unauthorized errors")
        .register(meterRegistry);

    this.http403Counter = Counter.builder("security.http.error.403")
        .description("Number of HTTP 403 Forbidden errors")
        .register(meterRegistry);
  }

  /**
   * Mark an IP as suspicious
   */
  public void markIpAsSuspicious(String ipAddress, String reason) {
    suspiciousIpCounter.increment();

    meterRegistry.gauge("security.ip.suspicious.flag",
        Arrays.asList(Tag.of("ip", ipAddress), Tag.of("reason", reason)),
        1);

    log.warn("IP marked as suspicious: {} - Reason: {}", ipAddress, reason);
  }

  /**
   * Record HTTP request for traffic analysis
   */
  public void recordHttpRequest(String ipAddress, String method, String endpoint) {
    int count = requestCountsByIp.getOrDefault(ipAddress, 0) + 1;
    requestCountsByIp.put(ipAddress, count);

    // Create counter with tags
    Counter.builder("security.http.requests")
        .description("HTTP requests by IP, method, and endpoint")
        .tags("ip", ipAddress, "method", method, "endpoint", endpoint)
        .register(meterRegistry)
        .increment();

    // Check for abnormal traffic (100+ requests from same IP in short time)
    if (count > 100) {
      markIpAsSuspicious(ipAddress, "Abnormal traffic volume");
    }
  }

  /**
   * Record HTTP 500 error
   */
  public void recordHttp500Error(String endpoint, String errorMessage) {
    http500Counter.increment();

    Counter.builder("security.http.error.500.by.endpoint")
        .description("HTTP 500 errors by endpoint")
        .tags("endpoint", endpoint)
        .register(meterRegistry)
        .increment();

    log.error("HTTP 500 error on endpoint: {} - Error: {}", endpoint, errorMessage);
  }

  /**
   * Record HTTP 401 Unauthorized error
   */
  public void recordHttp401Error(String ipAddress, String endpoint) {
    http401Counter.increment();

    Counter.builder("security.http.error.401.by.endpoint")
        .description("HTTP 401 errors by endpoint")
        .tags("ip", ipAddress, "endpoint", endpoint)
        .register(meterRegistry)
        .increment();

    log.warn("HTTP 401 Unauthorized from IP: {} on endpoint: {}", ipAddress, endpoint);
  }

  /**
   * Record HTTP 403 Forbidden error
   */
  public void recordHttp403Error(String ipAddress, String endpoint) {
    http403Counter.increment();

    Counter.builder("security.http.error.403.by.endpoint")
        .description("HTTP 403 errors by endpoint")
        .tags("ip", ipAddress, "endpoint", endpoint)
        .register(meterRegistry)
        .increment();

    log.warn("HTTP 403 Forbidden from IP: {} on endpoint: {}", ipAddress, endpoint);
  }

}

