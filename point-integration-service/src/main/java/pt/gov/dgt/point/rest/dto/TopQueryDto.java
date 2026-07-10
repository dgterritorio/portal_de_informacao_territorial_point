package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for top query statistics.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TopQueryDto {
    private String query;
    private Long count;
    private Double avgResponseTime;
}

