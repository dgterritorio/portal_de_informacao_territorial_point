package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * {@link TranslationPort} adapter that delegates to the DeepL REST API.
 * <p>
 * Activated by setting {@code translation.provider=deepl} in application properties and supplying a valid {@code translation.deepl.api-key}.
 * <p>
 * All texts are sent in a single batch request to minimise latency and API quota consumption. On any HTTP or parsing error the original texts are
 * returned so the caller always gets a usable result.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "translation.provider", havingValue = "deepl")
public class DeepLTranslationAdapter implements TranslationPort {

  private static final String SOURCE_LANG = "PT";

  @Value("${translation.deepl.api-key}")
  private String apiKey;

  @Value("${translation.deepl.api-url:https://api-free.deepl.com}")
  private String apiUrl;

  private final ObjectMapper objectMapper;

  private final HttpClient httpClient = HttpClient.newBuilder()
      .connectTimeout(Duration.ofSeconds(5))
      .build();

  @Override
  public List<String> translateBatch(List<String> texts, String targetLang) {
    if (texts.isEmpty()) {
      log.info("No texts to translate for targetLang={}, returning empty list", targetLang);
      return texts;
    }
    log.debug("Translating {} texts to {}", texts.size(), targetLang);
    try {
      String requestBody = objectMapper.writeValueAsString(Map.of(
          "text", texts,
          "source_lang", SOURCE_LANG,
          "target_lang", targetLang.toUpperCase()
      ));

      HttpRequest request = HttpRequest.newBuilder()
          .uri(URI.create(apiUrl + "/v2/translate"))
          .header("Authorization", "DeepL-Auth-Key " + apiKey)
          .header("Content-Type", "application/json")
          .POST(HttpRequest.BodyPublishers.ofString(requestBody))
          .timeout(Duration.ofSeconds(10))
          .build();

      log.debug("Sending DeepL request: {}", request);
      HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
      if (response.statusCode() != 200) {
        log.warn("DeepL API returned HTTP {} for targetLang={} — falling back to originals",
            response.statusCode(), targetLang);
        return texts;
      }

      JsonNode translations = objectMapper.readTree(response.body()).get("translations");
      List<String> results = new ArrayList<>(texts.size());
      for (JsonNode t : translations) {
        results.add(t.get("text").asText());
      }
      log.debug("DeepL: translated {} texts to {}", results.size(), targetLang);
      return results;

    } catch (Exception e) {
      log.warn("DeepL translation failed (targetLang={}) — falling back to originals: {}",
          targetLang, e.getMessage());
      return texts;
    }
  }
}

