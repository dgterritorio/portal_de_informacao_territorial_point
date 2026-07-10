package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO for user profile data transfer.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileDto {
    private Long id;
    private String userId;
    private String preferredLanguage;
    private String dashboardConfig;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    /** Phone number from the Keycloak {@code phoneNumber} user attribute. Null if not set. */
    private String phoneNumber;
}

