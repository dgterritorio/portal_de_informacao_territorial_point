package pt.gov.dgt.point.rest.runner;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.List;

/**
 * One-shot runner that populates the user_id (Keycloak UUID / JWT sub claim) column
 * in all five user-owned tables.
 *
 * Activation: set {@code point.backfill.user-ids.enabled=true} in application.properties
 * (or as an environment variable). Run once in the target environment, then disable.
 */
@Component
@ConditionalOnProperty(name = "point.backfill.user-ids.enabled", havingValue = "true")
@RequiredArgsConstructor
@Slf4j
public class UserIdBackfillRunner implements ApplicationRunner {

    @Value("${keycloak.admin.frontend-realm}")
    private String frontendRealm;

    private final Keycloak keycloakAdminClient;

    @PersistenceContext
    private EntityManager em;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        log.info("=== UserIdBackfillRunner started ===");
        backfillUserAlerts();
        backfillUserMessages();
        backfillAlertNotifications();
        backfillUserProfiles();
        backfillUserSearchHistory();
        log.info("=== UserIdBackfillRunner finished ===");
    }

    private void backfillUserAlerts() {
        @SuppressWarnings("unchecked")
        List<String> usernames = em
            .createNativeQuery("SELECT DISTINCT username FROM user_alerts WHERE user_id IS NULL")
            .getResultList();
        log.info("user_alerts: {} distinct usernames need backfill", usernames.size());
        for (String username : usernames) {
            String uuid = resolveUuid(username);
            if (uuid != null) {
                int updated = em.createNativeQuery(
                    "UPDATE user_alerts SET user_id = :uuid WHERE username = :uname AND user_id IS NULL")
                    .setParameter("uuid", uuid).setParameter("uname", username).executeUpdate();
                log.debug("user_alerts: '{}' → {} (rows: {})", username, uuid, updated);
            }
        }
    }

    private void backfillUserMessages() {
        @SuppressWarnings("unchecked")
        List<String> recipients = em
            .createNativeQuery("SELECT DISTINCT recipient_username FROM user_messages WHERE recipient_user_id IS NULL")
            .getResultList();
        log.info("user_messages (recipients): {} distinct usernames need backfill", recipients.size());
        for (String username : recipients) {
            String uuid = resolveUuid(username);
            if (uuid != null) {
                em.createNativeQuery(
                    "UPDATE user_messages SET recipient_user_id = :uuid WHERE recipient_username = :uname AND recipient_user_id IS NULL")
                    .setParameter("uuid", uuid).setParameter("uname", username).executeUpdate();
            }
        }
        @SuppressWarnings("unchecked")
        List<String> senders = em
            .createNativeQuery("SELECT DISTINCT sender_username FROM user_messages WHERE sender_user_id IS NULL AND sender_username IS NOT NULL")
            .getResultList();
        for (String username : senders) {
            String uuid = resolveUuid(username);
            if (uuid != null) {
                em.createNativeQuery(
                    "UPDATE user_messages SET sender_user_id = :uuid WHERE sender_username = :uname AND sender_user_id IS NULL")
                    .setParameter("uuid", uuid).setParameter("uname", username).executeUpdate();
            }
        }
    }

    private void backfillAlertNotifications() {
        @SuppressWarnings("unchecked")
        List<String> usernames = em
            .createNativeQuery("SELECT DISTINCT username FROM alert_notifications WHERE user_id IS NULL")
            .getResultList();
        log.info("alert_notifications: {} distinct usernames need backfill", usernames.size());
        for (String username : usernames) {
            String uuid = resolveUuid(username);
            if (uuid != null) {
                em.createNativeQuery(
                    "UPDATE alert_notifications SET user_id = :uuid WHERE username = :uname AND user_id IS NULL")
                    .setParameter("uuid", uuid).setParameter("uname", username).executeUpdate();
            }
        }
    }

    private void backfillUserProfiles() {
        @SuppressWarnings("unchecked")
        List<String> usernames = em
            .createNativeQuery("SELECT DISTINCT username FROM user_profiles WHERE user_id IS NULL")
            .getResultList();
        log.info("user_profiles: {} distinct usernames need backfill", usernames.size());
        for (String username : usernames) {
            String uuid = resolveUuid(username);
            if (uuid != null) {
                em.createNativeQuery(
                    "UPDATE user_profiles SET user_id = :uuid WHERE username = :uname AND user_id IS NULL")
                    .setParameter("uuid", uuid).setParameter("uname", username).executeUpdate();
            }
        }
    }

    private void backfillUserSearchHistory() {
        @SuppressWarnings("unchecked")
        List<String> usernames = em
            .createNativeQuery("SELECT DISTINCT username FROM user_search_history WHERE user_id IS NULL")
            .getResultList();
        log.info("user_search_history: {} distinct usernames need backfill", usernames.size());
        for (String username : usernames) {
            String uuid = resolveUuid(username);
            if (uuid != null) {
                em.createNativeQuery(
                    "UPDATE user_search_history SET user_id = :uuid WHERE username = :uname AND user_id IS NULL")
                    .setParameter("uuid", uuid).setParameter("uname", username).executeUpdate();
            }
        }
    }

    /**
     * Look up the Keycloak internal UUID for a username. Returns null if not found (user deleted).
     */
    private String resolveUuid(String username) {
        try {
            List<UserRepresentation> users = keycloakAdminClient.realm(frontendRealm)
                .users().search(username, true);
            if (users.isEmpty()) {
                log.warn("Backfill: no Keycloak user found for username '{}' — skipping", username);
                return null;
            }
            return users.get(0).getId();
        } catch (Exception e) {
            log.error("Backfill: error resolving UUID for '{}': {}", username, e.getMessage());
            return null;
        }
    }
}

