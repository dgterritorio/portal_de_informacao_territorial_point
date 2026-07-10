package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO for user activity statistics.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserStatisticsDto {

    private String username;
    private Long totalSearches;
    private Long totalMessages;
    private Long totalAlerts;
    private Long totalFeedback;
    private LocalDateTime lastSearchAt;
    private LocalDateTime lastMessageAt;
    private LocalDateTime firstActivityAt;
    
    // Aggregated statistics
    private Long totalUsers;
    private Long activeUsersLast7Days;
    private Long activeUsersLast30Days;
    private Long newUsersLast7Days;
    private Long newUsersLast30Days;
}

