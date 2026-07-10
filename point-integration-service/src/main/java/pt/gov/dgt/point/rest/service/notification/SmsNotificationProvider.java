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
 * SMS notification provider using AP Gateway.
 * 
 * This provider integrates with the Portuguese Public Administration SMS gateway.
 */
@Service
@Slf4j
public class SmsNotificationProvider implements NotificationProvider {

    private final RestTemplate restTemplate;
    private final String endpoint;
    private final String apiKey;
    private final String senderId;
    private final boolean enabled;

    public SmsNotificationProvider(
            RestTemplate restTemplate,
            @Value("${notifications.sms.endpoint:}") String endpoint,
            @Value("${notifications.sms.api-key:}") String apiKey,
            @Value("${notifications.sms.sender-id:PoInT}") String senderId,
            @Value("${notifications.sms.enabled:false}") boolean enabled) {
        this.restTemplate = restTemplate;
        this.endpoint = endpoint;
        this.apiKey = apiKey;
        this.senderId = senderId;
        this.enabled = enabled && endpoint != null && !endpoint.isBlank() 
                       && apiKey != null && !apiKey.isBlank();
    }

    @Override
    public NotificationResult send(AlertNotification notification) {
        if (!isEnabled()) {
            log.warn("SMS Gateway is not enabled or configured. Skipping SMS notification.");
            return NotificationResult.failure("SMS Gateway not configured");
        }

        try {
            log.info("Sending SMS notification to: {}", notification.getRecipientAddress());

            // Build SMS message (truncate if too long)
            String message = buildSmsMessage(notification);

            // Build SMS API request
            Map<String, Object> request = buildSmsRequest(notification.getRecipientAddress(), message);

            // Send request to SMS Gateway
            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + apiKey);
            headers.set("Content-Type", "application/json");

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

            ResponseEntity<Map> response = restTemplate.exchange(
                    endpoint + "/sms/send",
                    HttpMethod.POST,
                    entity,
                    Map.class
            );

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                String messageId = (String) response.getBody().get("messageId");
                log.info("SMS sent successfully. Message ID: {}", messageId);
                return NotificationResult.success(messageId);
            } else {
                String error = "SMS Gateway returned status: " + response.getStatusCode();
                log.error("Failed to send SMS: {}", error);
                return NotificationResult.failure(error);
            }

        } catch (Exception e) {
            log.error("Error sending SMS notification", e);
            return NotificationResult.failure("Exception: " + e.getMessage());
        }
    }

    @Override
    public AlertNotification.NotificationChannel getChannel() {
        return AlertNotification.NotificationChannel.SMS;
    }

    @Override
    public boolean isEnabled() {
        return enabled;
    }

    /**
     * Build SMS message from notification.
     * SMS messages are limited to 160 characters for standard GSM encoding.
     */
    private String buildSmsMessage(AlertNotification notification) {
        String message = notification.getSubject() + ": " + notification.getContent();
        
        // Truncate to 160 characters if needed
        if (message.length() > 160) {
            message = message.substring(0, 157) + "...";
        }
        
        return message;
    }

    /**
     * Build SMS API request payload.
     * 
     * Note: This is a generic implementation. The actual AP Gateway API structure
     * may differ and should be adjusted based on official documentation.
     */
    private Map<String, Object> buildSmsRequest(String phoneNumber, String message) {
        Map<String, Object> request = new HashMap<>();

        // Sender ID
        request.put("from", senderId);

        // Recipient phone number
        request.put("to", phoneNumber);

        // Message content
        request.put("message", message);

        // Message type
        request.put("type", "text");

        return request;
    }
}

