package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * DTO for Keycloak user information.
 * Represents user data retrieved from Keycloak.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class KeycloakUserDto {

    private String id;
    private String username;
    private String email;
    private Boolean emailVerified;
    private String firstName;
    private String lastName;
    private Boolean enabled;
    private Long createdTimestamp;
    private List<String> realmRoles;
    private Map<String, List<String>> attributes;
    
    // Additional fields from user statistics
    private Long totalSearches;
    private Long totalMessages;
    private Long totalAlerts;
    private Long totalFeedback;
    private LocalDateTime lastActivity;
    private LocalDateTime firstActivity;
}

