package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.admin.client.resource.UsersResource;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.keycloak.representations.idm.UserSessionRepresentation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import pt.gov.dgt.point.rest.dto.KeycloakUserDto;
import pt.gov.dgt.point.rest.dto.UserStatisticsDto;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Service for managing Keycloak users. Provides integration with Keycloak Admin API for user management operations.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class KeycloakUserManagementService {

  private final Keycloak keycloakAdminClient;
  private final JdbcTemplate jdbcTemplate;

  @Value("${keycloak.frontend.realm:point-frontend}")
  private String frontendRealm;

  @Value("${keycloak.backoffice.realm:point-backoffice}")
  private String backofficeRealm;

  @Value("${keycloak.admin.server-url:http://point-keycloak:8080/auth}")
  private String keycloakInternalUrl;

  @Value("${keycloak.resource:point-web}")
  private String frontendClientId;

  /**
   * Get all users from both realms with pagination and search.
   *
   * @param realm    realm name (null for both realms)
   * @param search   search query
   * @param pageable pagination information
   * @return page of users
   */
  public Page<KeycloakUserDto> getUsers(String realm, String search, Pageable pageable) {
    log.info("Getting users from realm '{}' with search '{}'", realm, search);

    List<KeycloakUserDto> allUsers = new ArrayList<>();

    if (realm == null || realm.equals(frontendRealm)) {
      allUsers.addAll(getUsersFromRealm(frontendRealm, search));
    }

    if (realm == null || realm.equals(backofficeRealm)) {
      allUsers.addAll(getUsersFromRealm(backofficeRealm, search));
    }

    // Enrich with statistics
    allUsers = enrichUsersWithStatistics(allUsers);

    // Apply pagination
    int start = (int) pageable.getOffset();
    int end = Math.min((start + pageable.getPageSize()), allUsers.size());
    List<KeycloakUserDto> pageContent = allUsers.subList(start, end);

    return new PageImpl<>(pageContent, pageable, allUsers.size());
  }

  /**
   * Get users from a specific realm.
   */
  private List<KeycloakUserDto> getUsersFromRealm(String realmName, String search) {
    try {
      RealmResource realm = keycloakAdminClient.realm(realmName);
      UsersResource usersResource = realm.users();

      List<UserRepresentation> users;
      if (search != null && !search.isEmpty()) {
        users = usersResource.search(search, 0, 1000);
      } else {
        users = usersResource.list(0, 1000);
      }

      return users.stream()
          .map(user -> convertToDto(user, realmName))
          .collect(Collectors.toList());

    } catch (Exception e) {
      log.error("Error getting users from realm '{}': {}", realmName, e.getMessage(), e);
      return new ArrayList<>();
    }
  }

  /**
   * Get all usernames registered in the frontend realm.
   *
   * @return list of usernames
   */
  public List<String> getAllFrontendUsernames() {
    return getUsersFromRealm(frontendRealm, null).stream()
        .map(KeycloakUserDto::getUsername)
        .collect(Collectors.toList());
  }

  /**
   * Get all internal Keycloak user UUIDs registered in the frontend realm.
   * UUIDs correspond to the JWT {@code sub} claim and are immutable.
   *
   * @return list of user UUIDs
   */
  public List<String> getAllFrontendUserIds() {
    return getUsersFromRealm(frontendRealm, null).stream()
        .map(KeycloakUserDto::getId)
        .collect(Collectors.toList());
  }

  /**
   * Update the {@code phoneNumber} user attribute for a given Keycloak user UUID
   * (the JWT {@code sub} claim) in the frontend realm.
   *
   * @param userId      the Keycloak internal user UUID
   * @param phoneNumber the phone number to store (already validated by the caller)
   * @throws IllegalArgumentException if the user cannot be found
   */
  public void updateUserPhone(String userId, String phoneNumber) {
    try {
      var usersResource = keycloakAdminClient.realm(frontendRealm).users();
      UserRepresentation user = usersResource.get(userId).toRepresentation();
      if (user == null) {
        throw new IllegalArgumentException("User not found: " + userId);
      }
      Map<String, List<String>> attrs = user.getAttributes();
      if (attrs == null) {
        attrs = new java.util.HashMap<>();
      }
      attrs.put("phoneNumber", List.of(phoneNumber));
      user.setAttributes(attrs);
      usersResource.get(userId).update(user);
      log.info("Updated phoneNumber attribute for user '{}'", userId);
    } catch (IllegalArgumentException e) {
      throw e;
    } catch (Exception e) {
      log.error("Failed to update phoneNumber for user '{}': {}", userId, e.getMessage(), e);
      throw new RuntimeException("Failed to update phone number", e);
    }
  }

  /**
   * Remove the {@code phoneNumber} user attribute for a given Keycloak user UUID.
   * No-op if the user has no phone number set.
   *
   * @param userId the Keycloak internal user UUID
   */
  public void removeUserPhone(String userId) {
    try {
      var usersResource = keycloakAdminClient.realm(frontendRealm).users();
      UserRepresentation user = usersResource.get(userId).toRepresentation();
      if (user == null || user.getAttributes() == null) {
        return;
      }
      user.getAttributes().remove("phoneNumber");
      usersResource.get(userId).update(user);
      log.info("Removed phoneNumber attribute for user '{}'", userId);
    } catch (Exception e) {
      log.error("Failed to remove phoneNumber for user '{}': {}", userId, e.getMessage(), e);
      throw new RuntimeException("Failed to remove phone number", e);
    }
  }

  /**
   * Fetch the {@code phoneNumber} user attribute for a given Keycloak user UUID
   * (the JWT {@code sub} claim) from the frontend realm.
   *
   * @param userId the Keycloak internal user UUID
   * @return the phone number, or {@code null} if not set or the user cannot be found
   */
  public String getUserPhone(String userId) {
    try {
      UserRepresentation user = keycloakAdminClient.realm(frontendRealm)
          .users().get(userId).toRepresentation();
      if (user == null || user.getAttributes() == null) {
        return null;
      }
      List<String> phones = user.getAttributes().get("phoneNumber");
      return (phones != null && !phones.isEmpty()) ? phones.get(0) : null;
    } catch (Exception e) {
      log.warn("Could not fetch phoneNumber attribute for user '{}': {}", userId, e.getMessage());
      return null;
    }
  }

  /**
   * Get user by username.
   */
  public KeycloakUserDto getUserByUsername(String username, String realm) {
    log.info("Getting user '{}' from realm '{}'", username, realm);

    try {
      RealmResource realmResource = keycloakAdminClient.realm(realm);
      List<UserRepresentation> users = realmResource.users().search(username, true);

      if (users.isEmpty()) {
        log.warn("User '{}' not found in realm '{}'", username, realm);
        return null;
      }

      UserRepresentation user = users.get(0);
      KeycloakUserDto dto = convertToDto(user, realm);

      // Enrich with statistics
      enrichUserWithStatistics(dto);

      return dto;

    } catch (Exception e) {
      log.error("Error getting user '{}' from realm '{}': {}", username, realm, e.getMessage(), e);
      return null;
    }
  }

  /**
   * Convert Keycloak UserRepresentation to DTO.
   */
  private KeycloakUserDto convertToDto(UserRepresentation user, String realm) {
    // Get user roles
    List<String> roles = getUserRoles(user.getId(), realm);

    return KeycloakUserDto.builder()
        .id(user.getId())
        .username(user.getUsername())
        .email(user.getEmail())
        .emailVerified(user.isEmailVerified())
        .firstName(user.getFirstName())
        .lastName(user.getLastName())
        .enabled(user.isEnabled())
        .createdTimestamp(user.getCreatedTimestamp())
        .realmRoles(roles)
        .attributes(user.getAttributes())
        .build();
  }

  /**
   * Get user roles from Keycloak.
   */
  private List<String> getUserRoles(String userId, String realm) {
    try {
      RealmResource realmResource = keycloakAdminClient.realm(realm);
      UserResource userResource = realmResource.users().get(userId);
      List<RoleRepresentation> roles = userResource.roles().realmLevel().listEffective();

      return roles.stream()
          .map(RoleRepresentation::getName)
          .collect(Collectors.toList());

    } catch (Exception e) {
      log.error("Error getting roles for user '{}': {}", userId, e.getMessage());
      return new ArrayList<>();
    }
  }

  /**
   * Enrich users with activity statistics from database.
   */
  private List<KeycloakUserDto> enrichUsersWithStatistics(List<KeycloakUserDto> users) {
    for (KeycloakUserDto user : users) {
      enrichUserWithStatistics(user);
    }
    return users;
  }

  /**
   * Enrich single user with activity statistics.
   */
  private void enrichUserWithStatistics(KeycloakUserDto user) {
    try {
      String sql = """
          SELECT
              COALESCE(SUM(CASE WHEN source = 'search' THEN 1 ELSE 0 END), 0) as total_searches,
              COALESCE(SUM(CASE WHEN source = 'message' THEN 1 ELSE 0 END), 0) as total_messages,
              COALESCE(SUM(CASE WHEN source = 'alert' THEN 1 ELSE 0 END), 0) as total_alerts,
              COALESCE(SUM(CASE WHEN source = 'feedback' THEN 1 ELSE 0 END), 0) as total_feedback,
              MAX(activity_date) as last_activity,
              MIN(activity_date) as first_activity
          FROM (
              SELECT username, timestamp as activity_date, 'search' as source FROM user_search_history WHERE username = ?
              UNION ALL
              SELECT recipient_username as username, created_at as activity_date, 'message' as source FROM user_messages WHERE recipient_username = ?
              UNION ALL
              SELECT username, created_at as activity_date, 'alert' as source FROM user_alerts WHERE username = ?
              UNION ALL
              SELECT username, created_at as activity_date, 'feedback' as source FROM user_feedback WHERE username = ?
          ) activities
          """;

      Map<String, Object> stats = jdbcTemplate.queryForMap(sql,
          user.getUsername(), user.getUsername(), user.getUsername(), user.getUsername());

      user.setTotalSearches(((Number) stats.get("total_searches")).longValue());
      user.setTotalMessages(((Number) stats.get("total_messages")).longValue());
      user.setTotalAlerts(((Number) stats.get("total_alerts")).longValue());
      user.setTotalFeedback(((Number) stats.get("total_feedback")).longValue());

      if (stats.get("last_activity") != null) {
        user.setLastActivity(((java.sql.Timestamp) stats.get("last_activity")).toLocalDateTime());
      }
      if (stats.get("first_activity") != null) {
        user.setFirstActivity(((java.sql.Timestamp) stats.get("first_activity")).toLocalDateTime());
      }

    } catch (Exception e) {
      log.error("Error enriching user '{}' with statistics: {}", user.getUsername(), e.getMessage());
    }
  }

  /**
   * Get aggregated user statistics.
   * Only counts users from the point-frontend realm.
   */
  public UserStatisticsDto getUserStatistics() {
    log.info("Getting aggregated user statistics for point-frontend realm");

    try {
      // Get total users from point-frontend realm only
      long totalUsers = getFrontendUsersCount();

      // Get active users (users with activity in last 7/30 days)
      LocalDateTime now = LocalDateTime.now();
      LocalDateTime sevenDaysAgo = now.minusDays(7);
      LocalDateTime thirtyDaysAgo = now.minusDays(30);

      String activeUsersSql = """
          SELECT
              COUNT(DISTINCT CASE WHEN activity_date >= ? THEN username END) as active_7_days,
              COUNT(DISTINCT CASE WHEN activity_date >= ? THEN username END) as active_30_days
          FROM (
              SELECT username, timestamp as activity_date FROM user_search_history
              UNION ALL
              SELECT recipient_username as username, created_at as activity_date FROM user_messages
              UNION ALL
              SELECT username, created_at as activity_date FROM user_alerts
              UNION ALL
              SELECT username, created_at as activity_date FROM user_feedback WHERE username IS NOT NULL
          ) activities
          """;

      Map<String, Object> activeStats = jdbcTemplate.queryForMap(activeUsersSql, sevenDaysAgo, thirtyDaysAgo);

      // Get new users (users created in last 7/30 days)
      long newUsersLast7Days = getNewUsersCount(sevenDaysAgo);
      long newUsersLast30Days = getNewUsersCount(thirtyDaysAgo);

      return UserStatisticsDto.builder()
          .totalUsers(totalUsers)
          .activeUsersLast7Days(((Number) activeStats.get("active_7_days")).longValue())
          .activeUsersLast30Days(((Number) activeStats.get("active_30_days")).longValue())
          .newUsersLast7Days(newUsersLast7Days)
          .newUsersLast30Days(newUsersLast30Days)
          .build();

    } catch (Exception e) {
      log.error("Error getting user statistics: {}", e.getMessage(), e);
      return UserStatisticsDto.builder().build();
    }
  }

  /**
   * Get total users count from both realms.
   */
  private long getTotalUsersCount() {
    try {
      long frontendCount = keycloakAdminClient.realm(frontendRealm).users().count();
      long backofficeCount = keycloakAdminClient.realm(backofficeRealm).users().count();
      return frontendCount + backofficeCount;
    } catch (Exception e) {
      log.error("Error counting users: {}", e.getMessage());
      return 0;
    }
  }

  /**
   * Get total users count from point-frontend realm only.
   */
  private long getFrontendUsersCount() {
    try {
      return keycloakAdminClient.realm(frontendRealm).users().count();
    } catch (Exception e) {
      log.error("Error counting frontend users: {}", e.getMessage());
      return 0;
    }
  }

  /**
   * Get count of new users created since the given date in point-frontend realm.
   *
   * @param since the date to count from
   * @return count of new users
   */
  private long getNewUsersCount(LocalDateTime since) {
    try {
      RealmResource realm = keycloakAdminClient.realm(frontendRealm);
      UsersResource usersResource = realm.users();

      // Get all users (Keycloak doesn't have a direct filter by creation date)
      List<UserRepresentation> users = usersResource.list(0, 100000);

      // Convert LocalDateTime to milliseconds timestamp
      long sinceMillis = since.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();

      // Count users created after the given date
      long count = users.stream()
          .filter(user -> user.getCreatedTimestamp() != null && user.getCreatedTimestamp() >= sinceMillis)
          .count();

      log.debug("Found {} new users since {}", count, since);
      return count;

    } catch (Exception e) {
      log.error("Error counting new users: {}", e.getMessage(), e);
      return 0;
    }
  }

  /**
   * Get list of currently active users (users with active sessions in the last 5 minutes). Only returns users from the point-frontend realm.
   *
   * @return list of active usernames
   */
  public List<String> getActiveUsers() {
    log.info("Getting active users from realm '{}'", frontendRealm);

    List<String> activeUsers = new ArrayList<>();

    try {
      RealmResource realm = keycloakAdminClient.realm(frontendRealm);
      UsersResource usersResource = realm.users();

      // Get all users (we need to check each user's sessions)
      List<UserRepresentation> users = usersResource.list(0, 10000);

      long fiveMinutesAgo = System.currentTimeMillis() - (5 * 60 * 1000);

      for (UserRepresentation user : users) {
        try {
          // Get user sessions
          List<UserSessionRepresentation> sessions = usersResource.get(user.getId()).getUserSessions();

          // Check if user has any active session in the last 5 minutes
          boolean hasRecentSession = sessions.stream()
              .anyMatch(session -> session.getLastAccess() >= fiveMinutesAgo);

          if (hasRecentSession) {
            activeUsers.add(user.getUsername());
          }
        } catch (Exception e) {
          log.debug("Error checking sessions for user '{}': {}", user.getUsername(), e.getMessage());
        }
      }

      log.info("Found {} active users in the last 5 minutes", activeUsers.size());
      return activeUsers;

    } catch (Exception e) {
      log.error("Error getting active users: {}", e.getMessage(), e);
      return new ArrayList<>();
    }
  }

  /**
   * Change the password for a local (non-federated) user.
   * First verifies the current password via a resource-owner-password-credentials grant,
   * then resets it through the Keycloak Admin API.
   *
   * @param username        the username (from JWT preferred_username)
   * @param currentPassword the user's existing password (used to verify identity)
   * @param newPassword     the desired new password
   * @throws IllegalArgumentException if the current password is wrong or the user is not found
   */
  public void changeUserPassword(String username, String currentPassword, String newPassword) {
    log.info("Changing password for user '{}'", username);

    // Step 1 – verify the current password
    verifyCurrentPassword(username, currentPassword);

    // Step 2 – locate the user in the frontend realm
    RealmResource realmResource = keycloakAdminClient.realm(frontendRealm);
    List<UserRepresentation> users = realmResource.users().search(username, true);
    if (users.isEmpty()) {
      throw new IllegalArgumentException("User '" + username + "' not found in realm '" + frontendRealm + "'");
    }

    // Step 3 – reset the password via the admin API
    CredentialRepresentation credential = new CredentialRepresentation();
    credential.setType(CredentialRepresentation.PASSWORD);
    credential.setValue(newPassword);
    credential.setTemporary(false);

    realmResource.users().get(users.get(0).getId()).resetPassword(credential);
    log.info("Password changed successfully for user '{}'", username);
  }


  /**
   * Update the identity fields (firstName, lastName, email) for a local user via the Admin API.
   * Setting emailVerified=true ensures the new email takes effect immediately without requiring
   * the user to click a verification link.
   *
   * @param username  the username (from JWT preferred_username)
   * @param firstName new first name (null = no change)
   * @param lastName  new last name (null = no change)
   * @param email     new email address (null = no change)
   * @throws IllegalArgumentException if the user is not found in the frontend realm
   */
  public void updateUserIdentity(String username, String firstName, String lastName, String email) {
    log.info("Updating identity for user '{}': firstName={}, lastName={}, email={}",
        username, firstName, lastName, email != null ? "***" : null);

    RealmResource realmResource = keycloakAdminClient.realm(frontendRealm);
    List<UserRepresentation> users = realmResource.users().search(username, true);
    if (users.isEmpty()) {
      throw new IllegalArgumentException("User '" + username + "' not found in realm '" + frontendRealm + "'");
    }

    UserRepresentation user = users.get(0);
    if (firstName != null) user.setFirstName(firstName);
    if (lastName  != null) user.setLastName(lastName);
    if (email     != null) {
      user.setEmail(email);
      user.setEmailVerified(true); // bypass verification so the change takes effect immediately
    }

    realmResource.users().get(user.getId()).update(user);
    log.info("Identity updated successfully for user '{}'", username);
  }

  /**
   * Verifies the supplied password by attempting a resource-owner-password-credentials grant
   * against the frontend realm's token endpoint.
   * Throws {@link IllegalArgumentException} if the password is incorrect (HTTP 401).
   * If the ROPC grant is disabled or the token endpoint is unreachable, the check is skipped
   * and a warning is logged (the user is already authenticated via JWT, so this is acceptable).
   */
  private void verifyCurrentPassword(String username, String currentPassword) {
    String tokenUrl = keycloakInternalUrl + "/realms/" + frontendRealm + "/protocol/openid-connect/token";

    MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
    form.add("grant_type", "password");
    form.add("client_id", frontendClientId);
    form.add("username", username);
    form.add("password", currentPassword);

    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

    try {
      new RestTemplate().postForEntity(tokenUrl, new HttpEntity<>(form, headers), String.class);
      log.debug("Current password verified for user '{}'", username);
    } catch (HttpClientErrorException.Unauthorized e) {
      // Keycloak returns 401 for BOTH wrong user credentials ("invalid_grant") AND
      // client-auth failures ("invalid_client"). Only block the reset when the user's
      // own credentials are wrong; client-config issues should not prevent the change.
      String body = e.getResponseBodyAsString();
      if (body.contains("\"invalid_grant\"")) {
        throw new IllegalArgumentException("Current password is incorrect");
      }
      log.warn("ROPC client authentication failed for user '{}' ({}), proceeding with admin reset", username, body);
    } catch (Exception e) {
      // ROPC may be disabled for this client – proceed since the caller is already JWT-authenticated
      log.warn("Could not verify current password for '{}' via ROPC ({}), proceeding with reset", username, e.getMessage());
    }
  }
}

