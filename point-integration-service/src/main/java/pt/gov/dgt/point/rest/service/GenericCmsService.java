package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import com.fasterxml.jackson.databind.ObjectMapper;
import pt.gov.dgt.point.rest.dto.CmsContentItem;
import pt.gov.dgt.point.rest.dto.CmsSlotResponse;
import pt.gov.dgt.point.rest.entity.CmsSlot;
import pt.gov.dgt.point.rest.entity.CmsSource;
import pt.gov.dgt.point.rest.repository.CmsSlotRepository;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Generic CMS service that resolves a slot from the database, calls the configured
 * CMS source (Drupal JSON:API), applies field mapping, and returns a normalised response.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GenericCmsService {

    private final CmsSlotRepository slotRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final Optional<StringRedisTemplate> redisTemplate;
    private final TranslationPort translationPort;

    private static final String CACHE_PREFIX   = "cms-content::";
    private static final String STRATEGY_TRANSLATE = "translate";

    /**
     * Fetch content for a slot, with caching.
     */
    public CmsSlotResponse fetchSlot(String slotId, String lang, int page, int size) {
        CmsSlot slot = slotRepository.findBySlotIdAndEnabledTrue(slotId)
                .orElseThrow(() -> new NoSuchElementException("CMS slot not found or disabled: " + slotId));
        log.debug("Resolved slot '{}' — contentType={}, strategy={}, rendererHint={}, source={}",
                slotId, slot.getContentType(), slot.getLangcodeStrategy(),
                slot.getRendererHint(), slot.getSource() != null ? slot.getSource().getBaseUrl() : "null");

        // Include the strategy in the cache key so that changing langcode_strategy via a
        // Flyway migration automatically busts any previously cached entries — preventing
        // stale PT content from being served for EN (or other language) requests after a
        // strategy upgrade (e.g. 'pt-pt' → 'translate:pt-pt').
        String strategy = slot.getLangcodeStrategy() != null ? slot.getLangcodeStrategy() : "none";
        String cacheKey = CACHE_PREFIX + slotId + "::" + strategy + "::" + lang + "::" + page + "::" + size;

        // Try cache first
        if (redisTemplate.isPresent()) {
            try {
                String cached = redisTemplate.get().opsForValue().get(cacheKey);
                if (cached != null) {
                    log.debug("Cache hit for slot '{}' lang={} page={}", slotId, lang, page);
                    return objectMapper.readValue(cached, CmsSlotResponse.class);
                }
            } catch (Exception e) {
                log.warn("Cache read failed for key {}: {}", cacheKey, e.getMessage());
            }
        }

        // Slots with langcodeStrategy="translate" or "translate:<sourceLang>" always pull
        // from Drupal using the source langcode; translation to the requested language is
        // handled at the service level. resolveEffectiveLang() extracts the correct Drupal
        // filter from the strategy string, so we can pass the request lang through directly.
        boolean shouldTranslate = isTranslateStrategy(slot.getLangcodeStrategy())
                && !"pt".equalsIgnoreCase(lang);

        int effectiveSize = slot.getDefaultSize() != null ? slot.getDefaultSize() : size;
        CmsSlotResponse response = fetchFromSource(slot, lang, page, effectiveSize);
        log.debug("Slot '{}' returned {} items (totalItems={}, page={}, size={})",
                slotId, response.getItems().size(), response.getTotalItems(), page, effectiveSize);

        if (shouldTranslate && !response.getItems().isEmpty()) {
            List<CmsContentItem> translatedItems = translateCmsItems(
                    response.getItems(), slot.getFieldMapping(), lang);
            response = response.toBuilder().items(translatedItems).build();
        }

        // Write to cache (key already includes lang — translated content is cached under its own key).
        // Only cache non-empty responses: caching an empty list would lock the slot out for the full
        // TTL whenever a transient misconfiguration (wrong langcode, Drupal downtime, etc.) causes
        // a miss, and the correct content would never surface until the TTL expires.
        if (redisTemplate.isPresent() && slot.getCacheTtlSeconds() > 0 && !response.getItems().isEmpty()) {
            try {
                String json = objectMapper.writeValueAsString(response);
                redisTemplate.get().opsForValue().set(cacheKey, json,
                        Duration.ofSeconds(slot.getCacheTtlSeconds()));
            } catch (Exception e) {
                log.warn("Cache write failed for key {}: {}", cacheKey, e.getMessage());
            }
        }

        return response;
    }

    /**
     * Fetch a single item from a slot by item ID.
     * If the source rejects the {@code include} parameter (HTTP 400), retries without it
     * so that metadata-only content types still render gracefully.
     */
    public CmsContentItem fetchSlotItem(String slotId, String itemId, String lang) {
        CmsSlot slot = slotRepository.findBySlotIdAndEnabledTrue(slotId)
                .orElseThrow(() -> new NoSuchElementException("CMS slot not found or disabled: " + slotId));

        CmsSource source = slot.getSource();

        List<String> includes = findImageIncludes(slot.getFieldMapping());

        UriComponentsBuilder itemUrlBuilder = UriComponentsBuilder
                .fromUriString(source.getBaseUrl())
                .pathSegment(slot.getContentType().split("/"))
                .pathSegment(itemId);
        if (!includes.isEmpty()) {
            itemUrlBuilder.queryParam("include", String.join(",", includes));
        }
        if (lang != null && !lang.isBlank()) {
            itemUrlBuilder.queryParam("filter[langcode]", lang);
        }
        String urlWithIncludes = itemUrlBuilder.build().toUriString();

        // Build a fallback URL without the include parameter for graceful degradation
        String urlWithoutIncludes = null;
        if (!includes.isEmpty()) {
            UriComponentsBuilder fallbackBuilder = UriComponentsBuilder
                    .fromUriString(source.getBaseUrl())
                    .pathSegment(slot.getContentType().split("/"))
                    .pathSegment(itemId);
            if (lang != null && !lang.isBlank()) {
                fallbackBuilder.queryParam("filter[langcode]", lang);
            }
            urlWithoutIncludes = fallbackBuilder.build().toUriString();
        }

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> rawResponse = fetchItemWithIncludeFallback(
                    urlWithIncludes, urlWithoutIncludes, includes, slotId, itemId);
            if (rawResponse == null || !rawResponse.containsKey("data")) {
                return null;
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> data = (Map<String, Object>) rawResponse.get("data");
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> included = (List<Map<String, Object>>) rawResponse.get("included");

            CmsContentItem item = mapItem(data, slot.getFieldMapping(), included, source.getBaseUrl());
            if (item != null) {
                log.debug("Fetched item '{}' from slot '{}' — fields: {}", itemId, slotId, item.getFields().keySet());
            }
            return item;
        } catch (Exception e) {
            log.error("Error fetching item {} from slot {}: {}", itemId, slotId, e.getMessage());
            return null;
        }
    }

    /**
     * Attempts to fetch a single item using the full URL (with includes).
     * If the source returns HTTP 400 and includes were present, retries without them.
     */
    private Map<String, Object> fetchItemWithIncludeFallback(
            String urlWithIncludes, String urlWithoutIncludes,
            List<String> includes, String slotId, String itemId) {

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.getForObject(urlWithIncludes, Map.class);
            log.debug("Fetched item from URL: {}", urlWithIncludes);
            return response;
        } catch (HttpClientErrorException e) {
            if (e.getStatusCode().value() == 400 && !includes.isEmpty() && urlWithoutIncludes != null) {
                log.warn("Include parameter rejected for slot '{}' item {}. Retrying without includes. Error: {}",
                        slotId, itemId, e.getMessage());
                @SuppressWarnings("unchecked")
                Map<String, Object> fallbackResponse = restTemplate.getForObject(urlWithoutIncludes, Map.class);
                return fallbackResponse;
            }
            throw e;
        }
    }

    /**
     * Invalidate all cache entries for a given slot.
     */
    public void invalidateCache(String slotId) {
        if (redisTemplate.isPresent()) {
            try {
                Set<String> keys = redisTemplate.get().keys(CACHE_PREFIX + slotId + "::*");
                if (keys != null && !keys.isEmpty()) {
                    redisTemplate.get().delete(keys);
                    log.info("Invalidated {} cache entries for slot '{}'", keys.size(), slotId);
                }
            } catch (Exception e) {
                log.warn("Cache invalidation failed for slot {}: {}", slotId, e.getMessage());
            }
        }
    }

    /**
     * Preview: fetch first N items for a slot (bypasses cache).
     * Attaches diagnostic information so admins can see the exact source URL
     * and any errors without having to check server logs.
     */
    public CmsSlotResponse preview(UUID slotUuid, int maxItems) {
        CmsSlot slot = slotRepository.findById(slotUuid)
                .orElseThrow(() -> new NoSuchElementException("CMS slot not found: " + slotUuid));
        return fetchFromSource(slot, null, 0, maxItems, true);
    }

    /**
     * Preview a single item from a slot by its Drupal item ID (bypasses cache).
     * Used by the backoffice to show admins what the end-user will see for a
     * specific CMS page before saving it.
     *
     * @param slotUuid the internal UUID of the CMS slot
     * @param itemId   the Drupal node/item ID to fetch
     * @return a {@link CmsSlotResponse} containing the single mapped item,
     *         or an empty response if the item is not found
     * @throws NoSuchElementException if the slot does not exist
     */
    public CmsSlotResponse previewItem(UUID slotUuid, String itemId) {
        CmsSlot slot = slotRepository.findById(slotUuid)
                .orElseThrow(() -> new NoSuchElementException("CMS slot not found: " + slotUuid));

        CmsContentItem item = fetchSlotItem(slot.getSlotId(), itemId, null);
        List<CmsContentItem> items = item != null ? List.of(item) : List.of();

        return CmsSlotResponse.builder()
                .slotId(slot.getSlotId())
                .rendererHint(slot.getRendererHint())
                .page(0)
                .size(1)
                .totalItems(items.size())
                .items(items)
                .build();
    }

    // ── Internal methods ─────────────────────────────────────────────────────

    private CmsSlotResponse fetchFromSource(CmsSlot slot, String lang, int page, int size) {
        return fetchFromSource(slot, lang, page, size, false);
    }

    @SuppressWarnings("unchecked")
    private CmsSlotResponse fetchFromSource(CmsSlot slot, String lang, int page, int size, boolean withDiagnostics) {
        CmsSource source = slot.getSource();

        UriComponentsBuilder sourceUrlBuilder = UriComponentsBuilder
                .fromUriString(source.getBaseUrl())
                .pathSegment(slot.getContentType().split("/"));

        if (slot.getSortParam() != null && !slot.getSortParam().isBlank()) {
            sourceUrlBuilder.queryParam("sort", slot.getSortParam());
        }
        if (slot.getFilterPublished()) {
            sourceUrlBuilder.queryParam("filter[status]", "1");
        }
        String effectiveLang = resolveEffectiveLang(slot.getLangcodeStrategy(), lang);
        if (effectiveLang != null) {
            sourceUrlBuilder.queryParam("filter[langcode]", effectiveLang);
        }
        if (slot.getQueryFilters() != null) {
            slot.getQueryFilters().forEach(sourceUrlBuilder::queryParam);
        }
        sourceUrlBuilder.queryParam("page[offset]", page * size);
        sourceUrlBuilder.queryParam("page[limit]", size);

        List<String> includes = findImageIncludes(slot.getFieldMapping());
        if (!includes.isEmpty()) {
            sourceUrlBuilder.queryParam("include", String.join(",", includes));
        }

        String url = sourceUrlBuilder.build().toUriString();
        log.info("Fetching CMS slot '{}' from: {}", slot.getSlotId(), url);

        final String finalUrl = url;
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> rawResponse = restTemplate.getForObject(url, Map.class);
            if (rawResponse == null) {
                return emptyResponse(slot, page, size, withDiagnostics
                        ? CmsSlotResponse.Diagnostics.builder()
                                .sourceUrl(finalUrl).rawItemCount(0)
                                .error("CMS returned an empty response (HTTP 200 but null body)")
                                .build()
                        : null);
            }

            // Parse items
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> dataList = rawResponse.get("data") instanceof List
                    ? (List<Map<String, Object>>) rawResponse.get("data")
                    : List.of();

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> included = (List<Map<String, Object>>) rawResponse.get("included");

            log.debug("Slot '{}' — raw items from source: {}, included resources: {}",
                    slot.getSlotId(), dataList.size(), included != null ? included.size() : 0);

            List<CmsContentItem> items = dataList.stream()
                    .map(node -> mapItem(node, slot.getFieldMapping(), included, source.getBaseUrl()))
                    .filter(Objects::nonNull)
                    .filter(item -> !shouldExcludeItem(item, slot.getExcludeFilters()))
                    .collect(Collectors.toList());

            log.debug("Slot '{}' — mapped {} items after filtering (excluded {} by exclude filters)",
                    slot.getSlotId(), items.size(), dataList.size() - items.size());

            // Post-processing for menu-tree
            if ("menu-tree".equals(slot.getRendererHint())) {
                items = buildMenuTree(items);
            }

            // Extract total count from meta
            long totalItems = items.size();
            if (rawResponse.containsKey("meta")) {
                @SuppressWarnings("unchecked")
                Map<String, Object> meta = (Map<String, Object>) rawResponse.get("meta");
                if (meta != null && meta.containsKey("count")) {
                    totalItems = ((Number) meta.get("count")).longValue();
                }
            }

            CmsSlotResponse.Diagnostics diagnostics = null;
            if (withDiagnostics) {
                CmsSlotResponse.Diagnostics.DiagnosticsBuilder diagBuilder =
                        CmsSlotResponse.Diagnostics.builder()
                                .sourceUrl(finalUrl)
                                .httpStatus(200)
                                .rawItemCount(dataList.size());

                // When the filtered query returns nothing, fire a second minimal probe
                // (no filters, page[limit]=1) to get the total count of this content type.
                // This distinguishes "wrong content type path" (totalInSource=0) from
                // "content exists but is filtered out" (totalInSource>0).
                if (dataList.isEmpty()) {
                    String probeUrl = UriComponentsBuilder
                            .fromUriString(source.getBaseUrl())
                            .pathSegment(slot.getContentType().split("/"))
                            .queryParam("page[offset]", "0")
                            .queryParam("page[limit]", "1")
                            .build()
                            .toUriString();
                    try {
                        Map<String, Object> probeResponse = restTemplate.getForObject(probeUrl, Map.class);
                        long totalInSource = 0L;
                        if (probeResponse != null) {
                            List<?> probeData = probeResponse.get("data") instanceof List
                                    ? (List<?>) probeResponse.get("data") : List.of();
                            Map<String, Object> probeMeta = probeResponse.get("meta") instanceof Map
                                    ? (Map<String, Object>) probeResponse.get("meta") : null;
                            if (probeMeta != null && probeMeta.containsKey("count")) {
                                totalInSource = ((Number) probeMeta.get("count")).longValue();
                            } else {
                                totalInSource = probeData.size();
                            }
                        }
                        diagBuilder.totalInSource(totalInSource);
                        diagBuilder.hint(buildHint(slot, lang, totalInSource));
                    } catch (Exception probeEx) {
                        diagBuilder.totalInSource(0L);
                        diagBuilder.hint("Could not probe source: " + probeEx.getMessage());
                    }
                }

                diagnostics = diagBuilder.build();
            }

            return CmsSlotResponse.builder()
                    .slotId(slot.getSlotId())
                    .rendererHint(slot.getRendererHint())
                    .page(page)
                    .size(size)
                    .totalItems(totalItems)
                    .items(items)
                    .diagnostics(diagnostics)
                    .build();

        } catch (HttpClientErrorException e) {
            // 4xx — content type likely wrong or content doesn't exist yet; log at WARN without HTML body
            log.warn("CMS slot '{}' — HTTP {} from source: {}",
                    slot.getSlotId(), e.getStatusCode().value(), finalUrl);
            return emptyResponse(slot, page, size, withDiagnostics
                    ? CmsSlotResponse.Diagnostics.builder()
                            .sourceUrl(finalUrl)
                            .httpStatus(e.getStatusCode().value())
                            .error("HTTP " + e.getStatusCode().value() + " " + e.getStatusText()
                                    + " — check that the content type path is correct in the slot configuration")
                            .rawItemCount(0)
                            .build()
                    : null);
        } catch (HttpServerErrorException e) {
            // 5xx — source is up but broken; log at WARN without body
            log.warn("CMS slot '{}' — HTTP {} from source: {}",
                    slot.getSlotId(), e.getStatusCode().value(), finalUrl);
            return emptyResponse(slot, page, size, withDiagnostics
                    ? CmsSlotResponse.Diagnostics.builder()
                            .sourceUrl(finalUrl)
                            .httpStatus(e.getStatusCode().value())
                            .error("HTTP " + e.getStatusCode().value() + " " + e.getStatusText()
                                    + " — the CMS source returned a server error")
                            .rawItemCount(0)
                            .build()
                    : null);
        } catch (ResourceAccessException e) {
            // Connection refused / timeout — source is unreachable
            log.warn("CMS slot '{}' — cannot reach source {}: {}", slot.getSlotId(), finalUrl, e.getMessage());
            return emptyResponse(slot, page, size, withDiagnostics
                    ? CmsSlotResponse.Diagnostics.builder()
                            .sourceUrl(finalUrl)
                            .error("Cannot reach CMS source: " + e.getMessage())
                            .rawItemCount(0)
                            .build()
                    : null);
        } catch (Exception e) {
            log.error("Unexpected error fetching CMS slot '{}': {}", slot.getSlotId(), e.getMessage(), e);
            return emptyResponse(slot, page, size, withDiagnostics
                    ? CmsSlotResponse.Diagnostics.builder()
                            .sourceUrl(finalUrl)
                            .error(e.getClass().getSimpleName() + ": " + e.getMessage())
                            .rawItemCount(0)
                            .build()
                    : null);
        }
    }

    @SuppressWarnings("unchecked")
    private CmsContentItem mapItem(Map<String, Object> node, Map<String, Object> fieldMapping,
                                    List<Map<String, Object>> included, String sourceBaseUrl) {
        try {
            String id = (String) node.get("id");
            Map<String, Object> fields = new LinkedHashMap<>();

            for (Map.Entry<String, Object> entry : fieldMapping.entrySet()) {
                String outputField = entry.getKey();
                Map<String, Object> mapping = (Map<String, Object>) entry.getValue();
                String sourcePath = (String) mapping.get("source");
                String fieldType = (String) mapping.get("type");

                Object value;
                if ("image".equals(fieldType)) {
                    value = resolveImageField(node, sourcePath, included, sourceBaseUrl);
                } else {
                    value = resolveFieldPath(node, sourcePath);
                    value = convertFieldType(value, fieldType);
                }

                // Process HTML body fields to rewrite relative image URLs to absolute
                if (value instanceof String str && "html".equals(fieldType)) {
                    value = processBodyHtml(str, sourceBaseUrl);
                }

                fields.put(outputField, value);
            }

            return CmsContentItem.builder()
                    .id(id)
                    .fields(fields)
                    .children(List.of())
                    .build();
        } catch (Exception e) {
            log.warn("Error mapping CMS item: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Resolve a dot-separated field path against a Drupal JSON:API node.
     * E.g. "attributes.field_answer.value" traverses node -> attributes -> field_answer -> value
     */
    @SuppressWarnings("unchecked")
    private Object resolveFieldPath(Map<String, Object> node, String path) {
        if (path == null || path.isBlank()) return null;

        // Special case: "id" maps directly to node id
        if ("id".equals(path)) return node.get("id");

        String[] parts = path.split("\\.");
        Object current = node;
        for (String part : parts) {
            if (current instanceof Map) {
                current = ((Map<String, Object>) current).get(part);
            } else {
                return null;
            }
        }
        return current;
    }

    // ── Exclude-filter helpers ──────────────────────────────────────────────

    private static final String OPERATOR_EQ          = "eq";
    private static final String OPERATOR_CONTAINS     = "contains";
    private static final String OPERATOR_STARTS_WITH  = "starts_with";

    /**
     * Returns {@code true} if the item matches ANY of the exclusion rules (OR logic).
     * An empty or null filter list means nothing is excluded.
     */
    private boolean shouldExcludeItem(CmsContentItem item, List<Map<String, Object>> excludeFilters) {
        if (excludeFilters == null || excludeFilters.isEmpty()) {
            return false;
        }
        for (Map<String, Object> rule : excludeFilters) {
            if (matchesRule(item, rule)) {
                log.debug("Excluding item '{}' — matched rule: {}", item.getId(), rule);
                return true;
            }
        }
        return false;
    }

    /**
     * Evaluates a single exclusion rule against a mapped CMS item.
     * The field value is URL-decoded before comparison so that percent-encoded
     * characters (e.g. {@code %C3%A7} → {@code ç}) match their clear-text equivalents.
     */
    private boolean matchesRule(CmsContentItem item, Map<String, Object> rule) {
        String fieldName = (String) rule.get("field");
        String operator  = (String) rule.get("operator");
        String expected  = (String) rule.get("value");

        if (fieldName == null || operator == null || expected == null) {
            log.warn("Malformed exclude filter rule — skipping: {}", rule);
            return false;
        }

        Object rawValue = item.getFields().get(fieldName);
        if (rawValue == null) {
            return false;
        }

        String actual = urlDecodeQuietly(rawValue.toString()).toLowerCase();
        String lowerExpected = expected.toLowerCase();

        return switch (operator.toLowerCase()) {
            case OPERATOR_EQ          -> actual.equals(lowerExpected);
            case OPERATOR_CONTAINS    -> actual.contains(lowerExpected);
            case OPERATOR_STARTS_WITH -> actual.startsWith(lowerExpected);
            default -> {
                log.warn("Unknown exclude filter operator '{}' — skipping rule", operator);
                yield false;
            }
        };
    }

    /**
     * URL-decodes a string, returning the original value if decoding fails.
     * This is needed because image URLs from Drupal contain percent-encoded
     * non-ASCII characters (e.g. {@code Legisla%C3%A7%C3%A3o}) while the
     * filter value is stored as clear-text UTF-8 (e.g. {@code Legislação}).
     */
    private String urlDecodeQuietly(String value) {
        try {
            return URLDecoder.decode(value, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return value;
        }
    }

    private Object convertFieldType(Object value, String type) {
        if (value == null) return null;
        return switch (type) {
            case "integer" -> {
                if (value instanceof Number) yield ((Number) value).intValue();
                try { yield Integer.parseInt(value.toString()); }
                catch (NumberFormatException e) { yield 0; }
            }
            case "decimal" -> {
                if (value instanceof Number) yield ((Number) value).doubleValue();
                try { yield Double.parseDouble(value.toString()); }
                catch (NumberFormatException e) { yield 0.0; }
            }
            case "boolean" -> {
                if (value instanceof Boolean) yield value;
                yield Boolean.parseBoolean(value.toString());
            }
            case "pipe-after" -> {
                String s = value.toString();
                int idx = s.lastIndexOf('|');
                yield idx >= 0 ? s.substring(idx + 1) : s;
            }
            default -> value instanceof String ? value : value.toString();
        };
    }

    /**
     * Resolve an image field. Handles multiple Drupal image patterns:
     * 1. Direct scalar URL (attributes.field_image_url)
     * 2. File relationship via included (relationships.field_image)
     * 3. Media → file chain
     * 4. Drupal-relative file paths
     * <p>
     * For sources with an HTTPS base URL (publicly reachable external instances,
     * e.g. dgterritorio.gov.pt) the resolved image URL is returned as an absolute
     * HTTPS URL so that clients can fetch it directly.
     * For HTTP sources (internal Docker instances) the existing internal image
     * proxy endpoint ({@code /api/drupal/image?path=...}) is used instead.
     */
    @SuppressWarnings("unchecked")
    private String resolveImageField(Map<String, Object> node, String sourcePath,
                                      List<Map<String, Object>> included, String sourceBaseUrl) {
        try {
            // Try direct scalar first
            Object directValue = resolveFieldPath(node, sourcePath);
            if (directValue instanceof String str && str.startsWith("http")) {
                return str;
            }

            // Try relationship-based resolution
            if (sourcePath.startsWith("relationships.")) {
                String relName = sourcePath.substring("relationships.".length());
                Map<String, Object> relationships = (Map<String, Object>) node.get("relationships");
                if (relationships == null) return null;

                Map<String, Object> rel = (Map<String, Object>) relationships.get(relName);
                if (rel == null) return null;

                Map<String, Object> relData = (Map<String, Object>) rel.get("data");
                if (relData == null) return null;

                String fileId = (String) relData.get("id");

                if (included != null && fileId != null) {
                    // Find matching included entity
                    for (Map<String, Object> inc : included) {
                        if (fileId.equals(inc.get("id"))) {
                            // Direct file--file entity
                            Map<String, Object> attrs = (Map<String, Object>) inc.get("attributes");
                            if (attrs != null) {
                                Map<String, Object> uri = (Map<String, Object>) attrs.get("uri");
                                if (uri != null) {
                                    String fileUrl = (String) uri.get("url");
                                    if (fileUrl != null) {
                                        return buildImageUrl(fileUrl, sourceBaseUrl);
                                    }
                                }
                            }
                            break;
                        }
                    }
                }
            }

            // Fallback: if direct value is a relative path
            if (directValue instanceof String str && str.startsWith("/")) {
                return buildImageUrl(str, sourceBaseUrl);
            }

            return null;
        } catch (Exception e) {
            log.warn("Failed to resolve image field '{}': {}", sourcePath, e.getMessage());
            return null;
        }
    }

    /**
     * Build the final image URL for a given file path.
     * <ul>
     *   <li>Already-absolute URLs are returned as-is.</li>
     *   <li>Relative paths from HTTPS sources are converted to absolute URLs using
     *       the source origin so clients can fetch them directly (no proxy needed).</li>
     *   <li>Relative paths from HTTP sources (internal Docker instances) are routed
     *       through the existing image proxy endpoint.</li>
     * </ul>
     */
    private String buildImageUrl(String filePath, String sourceBaseUrl) {
        if (filePath.startsWith("http")) {
            return filePath;
        }
        if (sourceBaseUrl != null && sourceBaseUrl.startsWith("https://")) {
            try {
                java.net.URI sourceUri = java.net.URI.create(sourceBaseUrl);
                String origin = sourceUri.getScheme() + "://" + sourceUri.getHost()
                        + (sourceUri.getPort() > 0 ? ":" + sourceUri.getPort() : "");
                return origin + filePath;
            } catch (Exception e) {
                log.warn("Could not build absolute image URL for '{}' from source '{}': {}",
                        filePath, sourceBaseUrl, e.getMessage());
            }
        }
        return "/api/drupal/image?path=" + filePath;
    }

    /**
     * Process HTML body content to rewrite relative image URLs to absolute URLs.
     * <p>
     * Drupal WYSIWYG editors often embed images with relative paths
     * (e.g. {@code /sites/default/files/image.jpg}). These URLs won't resolve
     * when served from the PoInT frontend, so we rewrite them to absolute URLs
     * using the same logic as {@link #buildImageUrl}.
     * </p>
     * <p>
     * If the source base URL is null or the HTML cannot be parsed, the original
     * HTML is returned unchanged (graceful degradation).
     * </p>
     *
     * @param bodyHtml     the raw HTML body content
     * @param sourceBaseUrl the CMS source base URL (may be null)
     * @return the processed HTML with absolute image URLs, or the original if processing fails
     */
    private String processBodyHtml(String bodyHtml, String sourceBaseUrl) {
        if (bodyHtml == null || bodyHtml.isBlank()) {
            return bodyHtml;
        }
        if (sourceBaseUrl == null) {
            return bodyHtml;
        }

        // Pattern: <img ... src="/path/to/image.jpg" ...> or <img ... src='/path/...'>
        // Captures: group(1)=prefix before URL, group(2)=the leading slash, group(3)=rest of path, group(4)=closing quote
        Pattern imgPattern = Pattern.compile(
                "(?i)(<img[^>]*\\s+src\\s*=\\s*['\"])(/)([^'\"]*)(['\"])"
        );
        Matcher matcher = imgPattern.matcher(bodyHtml);
        StringBuilder result = new StringBuilder(bodyHtml.length());
        int lastEnd = 0;
        int count = 0;

        while (matcher.find()) {
            String prefix = matcher.group(1);
            String path = matcher.group(2) + matcher.group(3);
            String quote = matcher.group(4);
            String absoluteUrl = buildImageUrl(path, sourceBaseUrl);

            result.append(bodyHtml, lastEnd, matcher.start());
            result.append(prefix).append(absoluteUrl).append(quote);
            lastEnd = matcher.end();
            count++;
        }
        result.append(bodyHtml.substring(lastEnd));

        if (count > 0) {
            log.debug("Rewrote {} relative image URL(s) in HTML body", count);
        }
        return result.toString();
    }

    /**
     * Find relationship field names that need to be included in the Drupal request
     * for image-type fields.
     */
    @SuppressWarnings("unchecked")
    private List<String> findImageIncludes(Map<String, Object> fieldMapping) {
        List<String> includes = new ArrayList<>();
        for (Map.Entry<String, Object> entry : fieldMapping.entrySet()) {
            Map<String, Object> mapping = (Map<String, Object>) entry.getValue();
            if ("image".equals(mapping.get("type"))) {
                String source = (String) mapping.get("source");
                if (source != null && source.startsWith("relationships.")) {
                    includes.add(source.substring("relationships.".length()));
                }
            }
        }
        return includes;
    }

    /**
     * Build a parent-child tree from a flat list of menu items.
     * Capped at depth 2 — items beyond depth 2 are flattened to depth 2.
     */
    private List<CmsContentItem> buildMenuTree(List<CmsContentItem> flatItems) {
        Map<String, CmsContentItem> byId = new LinkedHashMap<>();
        for (CmsContentItem item : flatItems) {
            // Ensure mutable children list
            item.setChildren(new ArrayList<>());
            byId.put(item.getId(), item);
        }

        List<CmsContentItem> roots = new ArrayList<>();
        for (CmsContentItem item : flatItems) {
            Object parentId = item.getFields().get("parent");
            if (parentId == null || parentId.toString().isBlank()) {
                roots.add(item);
            } else {
                CmsContentItem parent = byId.get(parentId.toString());
                if (parent != null) {
                    parent.getChildren().add(item);
                } else {
                    // Orphan — treat as root
                    roots.add(item);
                }
            }
        }

        // Flatten anything deeper than 2 levels
        for (CmsContentItem root : roots) {
            for (CmsContentItem child : root.getChildren()) {
                child.setChildren(List.of());
            }
        }

        return roots;
    }

    /**
     * Resolves the effective Drupal {@code filter[langcode]} value to use.
     *
     * @param strategy the slot's {@code langcodeStrategy} field
     * @param requestLang the {@code lang} parameter from the API call
     * @return the langcode to filter on, or {@code null} to omit the filter entirely
     */
    private String resolveEffectiveLang(String strategy, String requestLang) {
        if ("none".equalsIgnoreCase(strategy)) {
            return null;                          // language-neutral content — skip the filter
        }
        if (strategy != null && strategy.toLowerCase().startsWith(STRATEGY_TRANSLATE + ":")) {
            // "translate:<sourceLang>" — always fetch using the embedded source langcode
            // (e.g. "translate:pt-pt" → filter[langcode]=pt-pt), regardless of the requested lang.
            return strategy.substring(STRATEGY_TRANSLATE.length() + 1);
        }
        if (STRATEGY_TRANSLATE.equalsIgnoreCase(strategy)) {
            return "pt";                          // legacy format: always fetch PT
        }
        if (strategy != null && !strategy.isBlank() && !"passthrough".equalsIgnoreCase(strategy)) {
            return strategy;                      // fixed langcode pinned in slot config
        }
        // passthrough (null or "passthrough") — use whatever the caller sent
        return (requestLang != null && !requestLang.isBlank()) ? requestLang : null;
    }

    /**
     * Returns true if the slot's langcode strategy indicates automatic translation.
     * Supports both the legacy {@code "translate"} format and the current
     * {@code "translate:<sourceLang>"} format (e.g. {@code "translate:pt-pt"}).
     */
    private boolean isTranslateStrategy(String strategy) {
        if (strategy == null) return false;
        String lower = strategy.toLowerCase();
        return lower.equals(STRATEGY_TRANSLATE) || lower.startsWith(STRATEGY_TRANSLATE + ":");
    }

    private String buildHint(CmsSlot slot, String lang, long totalInSource) {
        if (totalInSource == 0) {
            return "The content type path '" + slot.getContentType()
                    + "' returned no items even without filters. "
                    + "Check that this content type exists in Drupal "
                    + "(visit /jsonapi/ on the source to list available resource types).";
        }
        String effectiveLang = resolveEffectiveLang(slot.getLangcodeStrategy(), lang);
        List<String> activeFilters = new ArrayList<>();
        if (slot.getFilterPublished()) {
            activeFilters.add("filter[status]=1 (published only)");
        }
        if (effectiveLang != null) {
            activeFilters.add("filter[langcode]=" + effectiveLang);
        }
        return totalInSource + " item(s) of type '" + slot.getContentType()
                + "' exist in the source, but all were excluded by active filters: "
                + String.join(", ", activeFilters)
                + ". Make sure the content is published"
                + (effectiveLang != null ? " and has a '" + effectiveLang + "' translation." : ".");
    }

    private CmsSlotResponse emptyResponse(CmsSlot slot, int page, int size) {
        return emptyResponse(slot, page, size, null);
    }

    private CmsSlotResponse emptyResponse(CmsSlot slot, int page, int size,
                                           CmsSlotResponse.Diagnostics diagnostics) {
        return CmsSlotResponse.builder()
                .slotId(slot.getSlotId())
                .rendererHint(slot.getRendererHint())
                .page(page)
                .size(size)
                .totalItems(0)
                .items(List.of())
                .diagnostics(diagnostics)
                .build();
    }

    // ── Translation helpers ───────────────────────────────────────────────────

    /**
     * Translates all text-typed fields of a list of CMS items in a single batch
     * API call. Field types declared as {@code image}, {@code integer},
     * {@code decimal} or {@code boolean} in the slot's field mapping are left
     * unchanged; all other fields (text, string, or untyped) are translated.
     *
     * @param items        source items (Portuguese)
     * @param fieldMapping the slot's field mapping (used to determine field types)
     * @param targetLang   BCP-47 base code, e.g. {@code "en"}
     * @return new list of items with translated field values
     */
    private List<CmsContentItem> translateCmsItems(List<CmsContentItem> items,
                                                    Map<String, Object> fieldMapping,
                                                    String targetLang) {
        Set<String> translatable = translatableFields(fieldMapping);
        if (translatable.isEmpty()) return items;

        // Flatten all non-blank translatable values into one list, tracking their origin
        List<String>  texts      = new ArrayList<>();
        List<Integer> itemIdxs   = new ArrayList<>();
        List<String>  fieldNames = new ArrayList<>();

        for (int i = 0; i < items.size(); i++) {
            Map<String, Object> fields = items.get(i).getFields();
            for (String field : translatable) {
                Object value = fields.get(field);
                if (value instanceof String s && !s.isBlank()) {
                    texts.add(s);
                    itemIdxs.add(i);
                    fieldNames.add(field);
                }
            }
        }

        if (texts.isEmpty()) return items;

        List<String> translated = translationPort.translateBatch(texts, targetLang);

        // Stamp translated values into mutable copies of the field maps
        List<Map<String, Object>> fieldSets = items.stream()
                .map(item -> new LinkedHashMap<>(item.getFields()))
                .collect(Collectors.toList());

        for (int k = 0; k < itemIdxs.size(); k++) {
            String t = k < translated.size() ? translated.get(k) : texts.get(k);
            fieldSets.get(itemIdxs.get(k)).put(fieldNames.get(k), t);
        }

        List<CmsContentItem> result = new ArrayList<>(items.size());
        for (int i = 0; i < items.size(); i++) {
            CmsContentItem orig = items.get(i);
            result.add(CmsContentItem.builder()
                    .id(orig.getId())
                    .fields(fieldSets.get(i))
                    .children(orig.getChildren())
                    .build());
        }
        log.info("CMS: translated {} items ({} text values) to {}", result.size(), texts.size(), targetLang);
        return result;
    }

    /**
     * Returns the set of field names that should be translated, derived from the
     * slot's field mapping. Fields with type {@code image}, {@code integer},
     * {@code decimal} or {@code boolean} are excluded; everything else is translated.
     */
    @SuppressWarnings("unchecked")
    private Set<String> translatableFields(Map<String, Object> fieldMapping) {
        Set<String> nonTranslatable = Set.of("image", "integer", "decimal", "boolean", "url", "pipe-after");
        Set<String> result = new LinkedHashSet<>();
        for (Map.Entry<String, Object> entry : fieldMapping.entrySet()) {
            Map<String, Object> mapping = (Map<String, Object>) entry.getValue();
            String type = (String) mapping.get("type");
            if (type == null || !nonTranslatable.contains(type)) {
                result.add(entry.getKey());
            }
        }
        return result;
    }
}

