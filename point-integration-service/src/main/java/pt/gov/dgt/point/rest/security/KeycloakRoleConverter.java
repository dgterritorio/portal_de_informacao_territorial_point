package pt.gov.dgt.point.rest.security;

import static pt.gov.dgt.point.rest.security.SecurityConstants.CLAIM_REALM_ACCESS;
import static pt.gov.dgt.point.rest.security.SecurityConstants.CLAIM_RESOURCE_ACCESS;
import static pt.gov.dgt.point.rest.security.SecurityConstants.ROLE_USER;
import static pt.gov.dgt.point.rest.security.SecurityConstants.TOKEN_ROLES;

import lombok.NonNull;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.*;

/**
 * Converter to extract roles from Keycloak JWT token and map them to Spring Security authorities. Keycloak stores roles in the "realm_access.roles"
 * claim.
 */
public class KeycloakRoleConverter implements Converter<Jwt, Collection<GrantedAuthority>> {

  @Override
  public Collection<@NonNull GrantedAuthority> convert(Jwt jwt) {
    Collection<GrantedAuthority> authorities = new ArrayList<>();

    // Extract realm roles from Keycloak token
    Map<String, Object> realmAccess = jwt.getClaim(CLAIM_REALM_ACCESS);
    if (realmAccess != null && realmAccess.containsKey(TOKEN_ROLES)) {
      @SuppressWarnings("unchecked")
      List<String> roles = (List<String>) realmAccess.get(TOKEN_ROLES);

      authorities.addAll(roles.stream()
          .map(role -> new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
          .toList());
    }

    // Extract resource/client roles from Keycloak token
    Map<String, Object> resourceAccess = jwt.getClaim(CLAIM_RESOURCE_ACCESS);
    if (resourceAccess != null) {
      resourceAccess.values().forEach(resource -> {
        if (resource instanceof Map) {
          @SuppressWarnings("unchecked")
          Map<String, Object> resourceMap = (Map<String, Object>) resource;
          if (resourceMap.containsKey(CLAIM_REALM_ACCESS)) {
            @SuppressWarnings("unchecked")
            List<String> roles = (List<String>) resourceMap.get(CLAIM_REALM_ACCESS);

            authorities.addAll(roles.stream()
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()))
                .toList());
          }
        }
      });
    }

    // If no roles found, add a default role
    if (authorities.isEmpty()) {
      authorities.add(new SimpleGrantedAuthority(ROLE_USER));
    }

    return authorities;
  }
}

