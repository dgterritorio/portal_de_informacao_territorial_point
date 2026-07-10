package pt.gov.dgt.point.rest.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CachePut;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import pt.gov.dgt.point.rest.dto.MapaPointItem;

import java.text.Normalizer;
import java.util.*;
import java.util.function.Consumer;
import java.util.stream.Collectors;

import static org.springframework.http.MediaType.APPLICATION_JSON_VALUE;

@Slf4j
@Service
public class MapaSearchService {

    private static final String USER_AGENT = "PoInT-Integration-Service/1.0";
    static final String CACHE_NAME = "mapaPointPool";

    @Value("${snig.api.base-url:https://snig.dgterritorio.gov.pt}")
    private String snigApiBaseUrl;

    private final RestTemplate restTemplate;
    private final CacheManager cacheManager;

    public MapaSearchService(RestTemplate restTemplate, CacheManager cacheManager) {
        this.restTemplate = restTemplate;
        this.cacheManager = cacheManager;
    }

    // ── Scheduled refresh ───────────────────────────────────────────

    @Scheduled(fixedDelay = 21_600_000L, initialDelay = 0L)
    @CachePut(value = CACHE_NAME, key = "'all'")
    public List<MapaPointItem> refreshPool() {
        return fetchPool();
    }

    /**
     * Fire-and-forget variant for manual admin-triggered refresh — runs in a background thread
     * so the HTTP endpoint can return immediately instead of blocking on ~700 GeoNetwork records.
     * Writes to the cache directly rather than going through {@link #refreshPool()} because a
     * self-invocation of that method from here would bypass the {@code @CachePut} proxy.
     */
    @Async
    public void refreshPoolAsync() {
        log.info("Manual MAPA pool refresh triggered");
        try {
            List<MapaPointItem> pool = fetchPool();
            Cache cache = cacheManager.getCache(CACHE_NAME);
            if (cache != null) {
                cache.put("all", pool);
            }
            log.info("Manual MAPA pool refresh finished: {} items", pool.size());
        } catch (Exception e) {
            log.error("Manual MAPA pool refresh failed: {}", e.getMessage(), e);
        }
    }

    private List<MapaPointItem> fetchPool() {
        log.info("Refreshing MAPA point pool from GeoNetwork");
        Set<String> seenUuids = new LinkedHashSet<>();
        List<MapaPointItem> pool = new ArrayList<>();
        pool.addAll(fetchPages("keyword=point", b -> b.queryParam("keyword", "point"), seenUuids));
        pool.addAll(fetchPages("dgt-open-data", b -> {
            b.queryParam("facet.q", "dataPolicy/Dados abertos");
            b.queryParam("facet.q", "orgNameSNIG/Direção-Geral do Território");
            b.queryParam("facet.q", "openServiceType/view");
        }, seenUuids));
        log.info("MAPA point pool refreshed: {} items", pool.size());
        return pool;
    }

    // ── Local search ────────────────────────────────────────────────

    @SuppressWarnings("unchecked")
    public List<MapaPointItem> searchPool(String query, int limit) {
        if (query == null || query.trim().isEmpty()) return List.of();
        var cache = cacheManager.getCache(CACHE_NAME);
        List<MapaPointItem> all = cache != null ? cache.get("all", List.class) : null;
        if (all == null || all.isEmpty()) {
            log.debug("MAPA pool cache is cold, returning empty results");
            return List.of();
        }
        String q = normalize(query.trim());
        return all.stream()
            .map(item -> Map.entry(item, score(item, q)))
            .filter(e -> e.getValue() > 0)
            .sorted(Map.Entry.<MapaPointItem, Integer>comparingByValue().reversed()
                .thenComparing(e -> e.getKey().title() != null ? e.getKey().title() : ""))
            .limit(limit)
            .map(Map.Entry::getKey)
            .collect(Collectors.toList());
    }

    // ── Scoring ─────────────────────────────────────────────────────

    int score(MapaPointItem item, String normalizedQuery) {
        if (normalizedQuery.isEmpty()) return 0;
        String title = normalize(item.title());
        String desc = normalize(item.description() != null ? item.description() : "");
        String[] queryTokens = normalizedQuery.split("\\s+");

        if (title.equals(normalizedQuery)) return 100;
        if (title.startsWith(normalizedQuery + " ") || title.startsWith(normalizedQuery + "-")) return 80;
        if (wordContains(title, normalizedQuery)) return 60;
        if (fuzzyContains(title, queryTokens)) return 40;
        if (wordContains(desc, normalizedQuery)) return 20;
        if (fuzzyContains(desc, queryTokens)) return 10;
        return 0;
    }

    /**
     * Returns true when {@code phrase} appears in {@code text} as a whole-word sequence.
     * A match requires the phrase to be preceded/followed by a word boundary (space, start/end,
     * or a punctuation character), so "point" does NOT match inside "pointo".
     */
    private boolean wordContains(String text, String phrase) {
        int idx = text.indexOf(phrase);
        while (idx >= 0) {
            boolean beforeOk = idx == 0 || !Character.isLetterOrDigit(text.charAt(idx - 1));
            int end = idx + phrase.length();
            boolean afterOk = end >= text.length() || !Character.isLetterOrDigit(text.charAt(end));
            if (beforeOk && afterOk) return true;
            idx = text.indexOf(phrase, idx + 1);
        }
        return false;
    }

    private boolean fuzzyContains(String text, String[] queryTokens) {
        if (text.isEmpty() || queryTokens.length == 0) return false;
        String[] textTokens = text.split("[\\s\\-_/]+");
        for (String qt : queryTokens) {
            if (qt.length() < 4) continue;
            for (String tt : textTokens) {
                if (tt.length() >= 3 && editDistance(tt, qt) <= 1) return true;
            }
        }
        return false;
    }

    // ── GeoNetwork pagination ────────────────────────────────────────

    @SuppressWarnings("unchecked")
    private List<MapaPointItem> fetchPages(String poolName,
                                           Consumer<UriComponentsBuilder> extraParams,
                                           Set<String> seenUuids) {
        List<MapaPointItem> items = new ArrayList<>();
        int from = 1;
        final int pageSize = 100;
        int total = Integer.MAX_VALUE;

        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.ACCEPT, APPLICATION_JSON_VALUE);
        headers.set(HttpHeaders.USER_AGENT, USER_AGENT);
        HttpEntity<String> entity = new HttpEntity<>(headers);

        while (from <= total) {
            try {
                UriComponentsBuilder builder = UriComponentsBuilder
                    .fromHttpUrl(snigApiBaseUrl + "/rndg/srv/por/q")
                    .queryParam("_content_type", "json")
                    .queryParam("fast", "index")
                    .queryParam("resultType", "details")
                    .queryParam("type", "dataset+or+series")
                    .queryParam("from", from)
                    .queryParam("to", from + pageSize - 1);
                extraParams.accept(builder);
                String url = builder.build().encode().toUriString();
                log.debug("Fetching pool '{}' from={}: {}", poolName, from, url);

                var response = restTemplate.exchange(url, HttpMethod.GET, entity, Object.class);
                if (!response.getStatusCode().is2xxSuccessful()
                        || !(response.getBody() instanceof Map<?, ?> body)) {
                    log.warn("Bad response for pool '{}' page from={}", poolName, from);
                    break;
                }

                if (total == Integer.MAX_VALUE) {
                    Object summary = body.get("summary");
                    if (summary instanceof Map<?, ?> s) {
                        Object count = s.get("@count");
                        if (count != null) {
                            try { total = Integer.parseInt(count.toString()); }
                            catch (NumberFormatException ignored) { total = 0; }
                        }
                    }
                }

                Object metadata = body.get("metadata");
                if (metadata instanceof List<?> records) {
                    for (Object obj : records) {
                        if (!(obj instanceof Map<?, ?> record)) continue;
                        MapaPointItem item = mapRecord(record);
                        if (item != null && seenUuids.add(item.id())) items.add(item);
                    }
                } else if (metadata instanceof Map<?, ?> record) {
                    // Single record returned as object (GeoNetwork quirk for 1-result pages)
                    MapaPointItem item = mapRecord(record);
                    if (item != null && seenUuids.add(item.id())) items.add(item);
                }

                from += pageSize;
            } catch (Exception e) {
                log.warn("Failed to fetch pool '{}' page from={}, stopping", poolName, from, e);
                break;
            }
        }
        log.info("Fetched {} items from pool '{}'", items.size(), poolName);
        return items;
    }

    // ── Record mapping ───────────────────────────────────────────────

    private MapaPointItem mapRecord(Map<?, ?> record) {
        String uuid = extractUuid(record);
        if (uuid == null) return null;

        String title = getStr(record, "defaultTitle");
        if (title == null) title = getStr(record, "title");

        String description = getStr(record, "defaultAbstract");
        if (description == null) description = getStr(record, "abstract");

        List<String> topicCats = extractTopicCats(record.get("topicCat"));
        String wmsUrl = extractWmsUrl(record.get("link"));
        double[] bbox = extractBbox(record.get("geonetworkBbox"));
        if (bbox == null) bbox = extractBbox(record.get("bbox"));
        String externalUrl = snigApiBaseUrl + "/rndg/srv/por/catalog.search#/metadata/" + uuid;

        return new MapaPointItem(uuid, title, description, wmsUrl, externalUrl, topicCats, bbox);
    }

    private String extractUuid(Map<?, ?> record) {
        Object geonetInfo = record.get("geonet:info");
        if (geonetInfo instanceof Map<?, ?> info) {
            Object uuid = info.get("uuid");
            if (uuid != null) return uuid.toString();
        }
        Object uuid = record.get("uuid");
        return uuid != null ? uuid.toString() : null;
    }

    private List<String> extractTopicCats(Object field) {
        if (field == null) return List.of();
        if (field instanceof List<?> list) {
            return list.stream().filter(Objects::nonNull)
                .map(Object::toString).filter(s -> !s.isBlank()).toList();
        }
        String str = field.toString().trim();
        if (str.isBlank()) return List.of();
        return Arrays.stream(str.split("[,;|]+"))
            .map(String::trim).filter(s -> !s.isBlank()).toList();
    }

    String extractWmsUrl(Object field) {
        if (field == null) return null;
        List<String> links = new ArrayList<>();
        if (field instanceof List<?> list) {
            list.stream().filter(Objects::nonNull).forEach(l -> links.add(l.toString()));
        } else {
            links.add(field.toString());
        }
        for (String link : links) {
            String[] parts = link.split("\\|");
            String url = Arrays.stream(parts)
                .filter(p -> p.toLowerCase().startsWith("http"))
                .findFirst().orElse(null);
            if (url == null) continue;
            boolean isWms = Arrays.stream(parts).anyMatch(p -> p.toUpperCase().contains("WMS"))
                || url.toLowerCase().contains("service=wms");
            if (isWms) return url;
        }
        return null;
    }

    private double[] extractBbox(Object field) {
        if (field == null) return null;
        String[] parts = field.toString().trim().split("[|\\s,]+");
        if (parts.length >= 4) {
            try {
                return new double[]{
                    Double.parseDouble(parts[0]), Double.parseDouble(parts[1]),
                    Double.parseDouble(parts[2]), Double.parseDouble(parts[3])
                };
            } catch (NumberFormatException ignored) {}
        }
        return null;
    }

    // ── Utilities ────────────────────────────────────────────────────

    private static String normalize(String s) {
        if (s == null) return "";
        String nfd = Normalizer.normalize(s, Normalizer.Form.NFD);
        return nfd.replaceAll("\\p{InCombiningDiacriticalMarks}", "").toLowerCase(Locale.ROOT);
    }

    private static int editDistance(String s, String t) {
        int m = s.length(), n = t.length();
        if (Math.abs(m - n) > 1) return 2;
        int[] prev = new int[n + 1];
        int[] curr = new int[n + 1];
        for (int j = 0; j <= n; j++) prev[j] = j;
        for (int i = 1; i <= m; i++) {
            curr[0] = i;
            for (int j = 1; j <= n; j++) {
                curr[j] = s.charAt(i - 1) == t.charAt(j - 1)
                    ? prev[j - 1]
                    : 1 + Math.min(prev[j - 1], Math.min(prev[j], curr[j - 1]));
            }
            int[] tmp = prev; prev = curr; curr = tmp;
        }
        return prev[n];
    }

    private static String getStr(Map<?, ?> map, String key) {
        Object v = map.get(key);
        return v != null ? v.toString() : null;
    }
}
