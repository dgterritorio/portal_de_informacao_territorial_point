package pt.gov.dgt.point.rest.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/**
 * Public REST endpoint that proxies semantic search requests to the internal
 * point-intelligence service. The {@code X-Internal-Key} header is injected server-side
 * so the key is never exposed to the browser.
 *
 * <p>Endpoint: {@code GET /api/intelligence}
 *
 * <p>Public — no authentication required.
 */
@RestController
@RequestMapping("/api/intelligence")
public class CrawlerSearchController {

    private static final Logger log = LoggerFactory.getLogger(CrawlerSearchController.class);

    @Value("${crawler.api.base-url:http://point-intelligence:8000}")
    private String crawlerBaseUrl;

    @Value("${crawler.api.internal-key:}")
    private String crawlerInternalKey;

    private final RestTemplate restTemplate;

    public CrawlerSearchController(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    /**
     * Proxy a semantic search request to the crawler {@code /search} endpoint.
     *
     * @param q        Natural-language query (required, min 2 chars)
     * @param k        Number of results to return (default 5, max 50)
     * @param external {@code true} = external pages only, {@code false} = internal only,
     *                 omit = both
     * @return JSON array of matching page chunks with relevance score and metadata
     */
    @GetMapping
    public ResponseEntity<?> search(
            @RequestParam String q,
            @RequestParam(defaultValue = "5") int k,
            @RequestParam(required = false) Boolean external
    ) {
        log.info("Crawler search request: q='{}', k={}, external={}", q, k, external);

        try {
            UriComponentsBuilder builder = UriComponentsBuilder
                    .fromHttpUrl(crawlerBaseUrl + "/search")
                    .queryParam("q", q)
                    .queryParam("k", k);

            if (external != null) {
                builder.queryParam("external", external);
            }

            HttpHeaders headers = new HttpHeaders();
            headers.set(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);
            if (crawlerInternalKey != null && !crawlerInternalKey.isBlank()) {
                headers.set("X-Internal-Key", crawlerInternalKey);
            }

            String url = builder.toUriString();
            log.debug("Forwarding crawler search to: {}", url);

            ResponseEntity<List> response = restTemplate.exchange(
                    url, HttpMethod.GET, new HttpEntity<>(headers), List.class);

            log.info("Crawler search returned {} result(s)",
                    response.getBody() != null ? response.getBody().size() : 0);

            return ResponseEntity.ok(response.getBody());

        } catch (Exception e) {
            log.error("Error forwarding request to crawler service: {}", e.getMessage());
            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Crawler service unavailable", "message", e.getMessage()));
        }
    }

    /**
     * Proxy a RAG ask request to the crawler {@code /ask} endpoint.
     *
     * <p>Accepts a JSON body with {@code question}, optional {@code k} (default 5)
     * and optional {@code external} filter, and returns the crawler's
     * {@code { question, answer, sources[] }} response.
     *
     * <p>Public — no authentication required.
     */
    @PostMapping("/ask")
    public ResponseEntity<?> ask(@RequestBody Map<String, Object> body) {
        String question = body.getOrDefault("question", "").toString().trim();
        log.info("Crawler ask request: question='{}'", question);

        if (question.length() < 2) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Question must be at least 2 characters"));
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);
            if (crawlerInternalKey != null && !crawlerInternalKey.isBlank()) {
                headers.set("X-Internal-Key", crawlerInternalKey);
            }

            // Forward the body as-is to the crawler (question, k, external, stream)
            Map<String, Object> crawlerBody = new java.util.HashMap<>(body);
            crawlerBody.put("stream", false); // always non-streaming for now

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(crawlerBody, headers);

            ResponseEntity<Map> response = restTemplate.exchange(
                    crawlerBaseUrl + "/ask", HttpMethod.POST, entity, Map.class);

            log.info("Crawler ask completed successfully");
            return ResponseEntity.ok(response.getBody());

        } catch (Exception e) {
            log.error("Error forwarding ask request to crawler service: {}", e.getMessage());
            return ResponseEntity
                    .status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("error", "Crawler service unavailable", "message", e.getMessage()));
        }
    }

    /**
     * Streaming SSE proxy: forwards GET /ask/stream from the intelligence service
     * to the browser so tokens appear in real time.
     *
     * <p>Uses {@code HttpURLConnection} directly so the response {@code InputStream}
     * can be piped into a {@code StreamingResponseBody} without buffering.
     *
     * @param q        Natural-language question (required, min 2 chars)
     * @param k        Number of context chunks (default 5, max 10)
     * @param external Filter internal/external pages; omit for all
     * @return Server-sent events stream ({@code text/event-stream})
     */
    @GetMapping(value = "/ask/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<StreamingResponseBody> askStream(
            @RequestParam String q,
            @RequestParam(defaultValue = "5") int k,
            @RequestParam(required = false) Boolean external
    ) {
        log.info("Crawler ask/stream request: q='{}', k={}", q, k);

        UriComponentsBuilder builder = UriComponentsBuilder
                .fromHttpUrl(crawlerBaseUrl + "/ask/stream")
                .queryParam("q", URLEncoder.encode(q, StandardCharsets.UTF_8))
                .queryParam("k", k);
        if (external != null) {
            builder.queryParam("external", external);
        }
        String streamUrl = builder.build(true).toUriString();

        final String internalKey = crawlerInternalKey;

        StreamingResponseBody body = outputStream -> {
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) new URL(streamUrl).openConnection();
                connection.setRequestMethod("GET");
                connection.setRequestProperty("Accept", "text/event-stream");
                if (internalKey != null && !internalKey.isBlank()) {
                    connection.setRequestProperty("X-Internal-Key", internalKey);
                }
                connection.setConnectTimeout(5_000);
                connection.setReadTimeout(130_000); // Ollama caps at 120 s

                try (InputStream is = connection.getInputStream()) {
                    byte[] buffer = new byte[1024];
                    int bytesRead;
                    while ((bytesRead = is.read(buffer)) != -1) {
                        outputStream.write(buffer, 0, bytesRead);
                        outputStream.flush();
                    }
                }
            } catch (Exception e) {
                log.error("Error streaming from intelligence service: {}", e.getMessage());
                String errEvent = "data: {\"error\":\"" + e.getMessage() + "\"}\n\n";
                outputStream.write(errEvent.getBytes(StandardCharsets.UTF_8));
                outputStream.flush();
            } finally {
                if (connection != null) connection.disconnect();
            }
        };

        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_EVENT_STREAM)
                .body(body);
    }
}

