package pt.gov.dgt.point.rest.service.notification;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import pt.gov.dgt.point.rest.entity.AlertNotification;

import java.util.HashMap;
import java.util.Map;

/**
 * SPNE (Serviço Público de Notificações Eletrónicas) notification provider.
 * 
 * This provider integrates with the Portuguese government's electronic notification service.
 */
@Service
@Slf4j
public class SpneNotificationProvider implements NotificationProvider {

    private final RestTemplate restTemplate;
    private final String endpoint;
    private final String apiKey;
    private final String entityId;
    private final boolean enabled;

    public SpneNotificationProvider(
            RestTemplate restTemplate,
            @Value("${notifications.spne.endpoint:}") String endpoint,
            @Value("${notifications.spne.api-key:}") String apiKey,
            @Value("${notifications.spne.entity-id:}") String entityId,
            @Value("${notifications.spne.enabled:false}") boolean enabled) {
        this.restTemplate = restTemplate;
        this.endpoint = endpoint;
        this.apiKey = apiKey;
        this.entityId = entityId;
        this.enabled = enabled && endpoint != null && !endpoint.isBlank() 
                       && apiKey != null && !apiKey.isBlank();
    }

    @Override
    public NotificationResult send(AlertNotification notification) {
        if (!isEnabled()) {
            log.warn("SPNE is not enabled or configured. Skipping SPNE notification.");
            return NotificationResult.failure("SPNE not configured");
        }

        try {
            log.info("Sending SPNE notification to: {}", notification.getRecipientAddress());

            // Build SPNE API request
            Map<String, Object> request = buildSpneRequest(notification);

            // Send request to SPNE API
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + apiKey);
            headers.set("Content-Type", "application/json");

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

            ResponseEntity<Map> response = restTemplate.exchange(
                    endpoint + "/notifications",
                    HttpMethod.POST,
                    entity,
                    Map.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                String messageId = (String) response.getBody().get("notificationId");
                log.info("SPNE notification sent successfully. Notification ID: {}", messageId);
                return NotificationResult.success(messageId);
            } else {
                String error = "SPNE returned status: " + response.getStatusCode();
                log.error("Failed to send SPNE notification: {}", error);
                return NotificationResult.failure(error);
            }

        } catch (Exception e) {
            log.error("Error sending SPNE notification", e);
            return NotificationResult.failure("Exception: " + e.getMessage());
        }
    }

    @Override
    public AlertNotification.NotificationChannel getChannel() {
        return AlertNotification.NotificationChannel.SPNE;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }

    /**
     * Build SPNE API request payload.
     * 
     * Note: This is a generic implementation. The actual SPNE API structure
     * may differ and should be adjusted based on official documentation.
     */
    private Map<String, Object> buildSpneRequest(AlertNotification notification) {
        Map<String, Object> request = new HashMap<>();

        // Entity information
        request.put("entityId", entityId);

        // Recipient information
        Map<String, String> recipient = new HashMap<>();
        recipient.put("email", notification.getRecipientAddress());
        recipient.put("userId", notification.getUserId());
        request.put("recipient", recipient);

        // Notification content
        Map<String, String> content = new HashMap<>();
        content.put("subject", notification.getSubject());
        content.put("body", notification.getContent());
        content.put("type", "ALERT");
        request.put("content", content);

        // Metadata
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("source", "PoInT");
        metadata.put("alertId", notification.getAlertId());
        request.put("metadata", metadata);

        return request;
    }
}

