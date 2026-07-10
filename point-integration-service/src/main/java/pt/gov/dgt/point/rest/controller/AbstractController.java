package pt.gov.dgt.point.rest.controller;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;

public class AbstractController {

  /**
   * Extract username from JWT token.
   */
  protected String extractUsername(Authentication authentication) {
    if (authentication == null || authentication.getPrincipal() == null) {
      throw new IllegalStateException("No authentication found");
    }

    if (authentication.getPrincipal() instanceof Jwt jwt) {
      String username = jwt.getClaimAsString("preferred_username");
      if (username == null || username.isEmpty()) {
        throw new IllegalStateException("No username found in JWT token");
      }
      return username;
    }

    throw new IllegalStateException("Invalid authentication type");
  }

  /**
   * Extract a username for audit purposes, tolerating non-JWT principals
   * (e.g. {@code @WithMockUser} in tests, or any future auth mechanism).
   * Falls back to {@link Authentication#getName()} when the principal isn't
   * a {@link Jwt}.
   */
  protected String extractUsernameForAudit(Authentication authentication) {
    if (authentication == null) {
      throw new IllegalStateException("No authentication found");
    }
    if (authentication.getPrincipal() instanceof Jwt jwt) {
      String username = jwt.getClaimAsString("preferred_username");
      if (username != null && !username.isEmpty()) {
        return username;
      }
    }
    return authentication.getName();
  }

  /**
   * Extract the immutable Keycloak internal user UUID from the JWT {@code sub} claim.
   * This value never changes regardless of username or email updates.
   */
  protected String extractUserId(Authentication authentication) {
    if (authentication == null || authentication.getPrincipal() == null) {
      throw new IllegalStateException("No authentication found");
    }

    if (authentication.getPrincipal() instanceof Jwt jwt) {
      String sub = jwt.getClaimAsString("sub");
      if (sub == null || sub.isBlank()) {
        throw new IllegalStateException("No sub claim found in JWT token");
      }
      return sub;
    }

    throw new IllegalStateException("Invalid authentication type");
  }

  /**
   * Extract the user's email address from the JWT {@code email} claim.
   * Returns {@code null} if the claim is absent (e.g. social-login accounts
   * that have not yet verified their email).
   */
  protected String extractEmail(Authentication authentication) {
    if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt) {
      return jwt.getClaimAsString("email");
    }
    return null;
  }
}
