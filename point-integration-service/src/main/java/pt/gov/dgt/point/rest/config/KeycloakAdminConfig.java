package pt.gov.dgt.point.rest.config;

import lombok.extern.slf4j.Slf4j;
import org.keycloak.OAuth2Constants;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.KeycloakBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuration for Keycloak Admin Client.
 * Provides admin access to Keycloak for user management operations.
 */
@Configuration
@Slf4j
public class KeycloakAdminConfig {

    @Value("${keycloak.admin.server-url:http://point-keycloak:8080}")
    private String keycloakAdminServerUrl;

    @Value("${keycloak.admin.realm:master}")
    private String adminRealm;

    @Value("${keycloak.admin.client-id:admin-cli}")
    private String adminClientId;

    @Value("${keycloak.admin.username:admin}")
    private String adminUsername;

    @Value("${keycloak.admin.password:admin}")
    private String adminPassword;

    /**
     * Create Keycloak admin client bean.
     * Uses admin credentials to access Keycloak Admin API.
     *
     * @return Keycloak admin client instance
     */
    @Bean
    public Keycloak keycloakAdminClient() {
        log.info("Initializing Keycloak Admin Client");
        log.info("  Server URL: {}", keycloakAdminServerUrl);
        log.info("  Admin Realm: {}", adminRealm);
        log.info("  Client ID: {}", adminClientId);
        log.info("  Username: {}", adminUsername);

        return KeycloakBuilder.builder()
                .serverUrl(keycloakAdminServerUrl)
                .realm(adminRealm)
                .grantType(OAuth2Constants.PASSWORD)
                .clientId(adminClientId)
                .username(adminUsername)
                .password(adminPassword)
                .build();
    }
}

