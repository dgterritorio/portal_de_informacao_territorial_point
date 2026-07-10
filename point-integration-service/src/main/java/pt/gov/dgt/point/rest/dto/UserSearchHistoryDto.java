package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO for user search history.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSearchHistoryDto {

    private Long id;
    private String query;
    private Integer resultCount;
    private LocalDateTime timestamp;
}

