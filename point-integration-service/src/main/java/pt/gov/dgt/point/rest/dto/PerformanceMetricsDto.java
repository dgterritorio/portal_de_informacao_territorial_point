package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO for API performance metrics.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PerformanceMetricsDto {

    private OverallMetrics overall;
    private List<EndpointMetrics> endpoints;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OverallMetrics {
        private Long totalRequests;
        private Double avgResponseTime;
        private Double errorRate;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EndpointMetrics {
        private String endpoint;
        private Long totalRequests;
        private Double avgResponseTime;
        private Double minResponseTime;
        private Double maxResponseTime;
        private Double errorRate;
    }
}

