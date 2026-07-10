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
import java.util.List;
import java.util.Map;

/**
 * Email notification provider using SendGrid API.
 */
@Service
@Slf4j
public class EmailNotificationProvider implements NotificationProvider {

    private final RestTemplate restTemplate;
    private final String apiKey;
    private final String fromEmail;
    private final String fromName;
    private final boolean enabled;

    public EmailNotificationProvider(
            RestTemplate restTemplate,
            @Value("${notifications.sendgrid.api-key:}") String apiKey,
            @Value("${notifications.sendgrid.from-email:noreply@point.gov.pt}") String fromEmail,
            @Value("${notifications.sendgrid.from-name:PoInT - Plataforma de Integração}") String fromName,
            @Value("${notifications.sendgrid.enabled:false}") boolean enabled) {
        this.restTemplate = restTemplate;
        this.apiKey = apiKey;
        this.fromEmail = fromEmail;
        this.fromName = fromName;
        this.enabled = enabled && apiKey != null && !apiKey.isBlank();
    }

    @Override
    public NotificationResult send(AlertNotification notification) {
        if (!isEnabled()) {
            log.warn("SendGrid is not enabled or configured. Skipping email notification.");
            return NotificationResult.failure("SendGrid not configured");
        }

        try {
            log.info("Sending email notification to: {}", notification.getRecipientAddress());

            // Build SendGrid API request
            Map<String, Object> request = buildSendGridRequest(notification);

            // Send request to SendGrid API
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + apiKey);
            headers.set("Content-Type", "application/json");

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

            ResponseEntity<Map> response = restTemplate.exchange(
                    "https://api.sendgrid.com/v3/mail/send",
                    HttpMethod.POST,
                    entity,
                    Map.class
            );

            if (response.getStatusCode().is2xxSuccessful()) {
                // SendGrid returns 202 Accepted with X-Message-Id header
                String messageId = response.getHeaders().getFirst("X-Message-Id");
                log.info("Email sent successfully. Message ID: {}", messageId);
                return NotificationResult.success(messageId);
            } else {
                String error = "SendGrid returned status: " + response.getStatusCode();
                log.error("Failed to send email: {}", error);
                return NotificationResult.failure(error);
            }

        } catch (Exception e) {
            log.error("Error sending email notification", e);
            return NotificationResult.failure("Exception: " + e.getMessage());
        }
    }

    @Override
    public AlertNotification.NotificationChannel getChannel() {
        return AlertNotification.NotificationChannel.EMAIL;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }

    /**
     * Build SendGrid API request payload.
     */
    private Map<String, Object> buildSendGridRequest(AlertNotification notification) {
        Map<String, Object> request = new HashMap<>();

        // Personalizations (recipients)
        Map<String, Object> personalization = new HashMap<>();
        personalization.put("to", List.of(Map.of("email", notification.getRecipientAddress())));
        personalization.put("subject", notification.getSubject());
        request.put("personalizations", List.of(personalization));

        // From
        Map<String, String> from = new HashMap<>();
        from.put("email", fromEmail);
        from.put("name", fromName);
        request.put("from", from);

        // Content
        Map<String, String> content = new HashMap<>();
        content.put("type", "text/plain");
        content.put("value", notification.getContent());
        request.put("content", List.of(content));

        return request;
    }
}

