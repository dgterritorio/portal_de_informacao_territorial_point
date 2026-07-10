package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO for search analytics data.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SearchAnalyticsDto {

  private Long totalSearches;
  private Double avgResponseTime;
  private List<SearchLogDto> searches;

  @Data
  @Builder
  @NoArgsConstructor
  @AllArgsConstructor
  public static class SearchLogDto {

    private Long id;
    private String query;
    private Integer resultsCount;
    private Integer responseTimeMs;
    private String timestamp;
  }
}

