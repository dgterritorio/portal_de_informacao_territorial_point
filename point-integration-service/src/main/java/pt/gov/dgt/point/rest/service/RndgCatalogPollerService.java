package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;
import pt.gov.dgt.point.rest.entity.RndgPollState;
import pt.gov.dgt.point.rest.repository.RndgCatalogEntryRepository;
import pt.gov.dgt.point.rest.repository.RndgPollStateRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.Objects;

/**
 * Polls the SNIG/RNDG GeoNetwork catalog (JSON Query Interface) for metadata records and upserts them into the local database.
 * <p>
 * Every poll is a <em>full catalog scan</em>: all pages are fetched regardless of changeDate, and change detection is content-based — an entry is
 * only considered "changed" when at least one of its stored fields differs from the incoming value. This catches updates to any metadata field
 * (title, abstract, categories, dates…) even when the upstream GeoNetwork record does not advance its changeDate.
 * </p>
 */
@Service
public class RndgCatalogPollerService {

  private static final Logger log = LoggerFactory.getLogger(RndgCatalogPollerService.class);
  private static final String USER_AGENT = "PoInT-Integration-Service/1.0";

  @Value("${rndg.catalog.base-url:https://snig.dgterritorio.gov.pt/rndg/srv/por/qi}")
  private String catalogBaseUrl;

  @Value("${rndg.catalog.page-size:50}")
  private int pageSize;

  private final RestTemplate restTemplate;
  private final ObjectMapper objectMapper;
  private final RndgCatalogEntryRepository catalogEntryRepository;
  private final RndgPollStateRepository pollStateRepository;

  public RndgCatalogPollerService(RestTemplate restTemplate,
      ObjectMapper objectMapper,
      RndgCatalogEntryRepository catalogEntryRepository,
      RndgPollStateRepository pollStateRepository) {
    this.restTemplate = restTemplate;
    this.objectMapper = objectMapper;
    this.catalogEntryRepository = catalogEntryRepository;
    this.pollStateRepository = pollStateRepository;
  }

  /**
   * Fire-and-forget variant: starts a catalog poll in a background thread and returns immediately. Used by the manual-trigger HTTP endpoint so it can
   * respond with 202 Accepted without waiting for potentially thousands of records to be fetched.
   */
  @Async
  public void pollAndStoreAsync() {
    log.info("Async RNDG catalog poll started");
    try {
      List<RndgCatalogEntry> changed = pollAndStore();
      log.info("Async RNDG catalog poll finished: {} entries changed/inserted.", changed.size());
    } catch (Exception e) {
      log.error("Async RNDG catalog poll failed: {}", e.getMessage(), e);
    }
  }

  /**
   * Full-scan poll: pages through every record in the RNDG catalog and applies content-based change detection against the local database.
   * <p>
   * An entry is considered changed when any of its stored fields differs from the incoming value — not just changeDate. This means updates to title,
   * abstract, topic categories, INSPIRE themes, referenceDate, or organisational metadata are all detected, even if the upstream record does not
   * advance its changeDate.
   * </p>
   *
   * @return the list of catalog entries that were newly inserted or whose fields changed; empty list when nothing changed or the upstream is
   * unreachable
   */
  public List<RndgCatalogEntry> pollAndStore() {
    log.info("Starting RNDG full-catalog poll (content-based change detection)");

    int from = 1;
    boolean hasMore = true;
    List<RndgCatalogEntry> changedEntries = new ArrayList<>();
    LocalDate maxChangeDate = null;

    while (hasMore) {
      int to = from + pageSize - 1;
      try {
        JsonNode response = fetchPage(from, to);
        if (response == null) {
          log.warn("Null response from RNDG catalog at page from={}", from);
          break;
        }

        int totalCount = parseTotalCount(response);
        List<RndgCatalogEntry> pageEntries = parseMetadataRecords(response);

        if (pageEntries.isEmpty()) {
          hasMore = false;
          continue;
        }

        for (RndgCatalogEntry entry : pageEntries) {
          // Content-based upsert: only persists and returns the entry when something changed
          upsertIfChanged(entry).ifPresent(changedEntries::add);
          if (entry.getChangeDate() != null &&
              (maxChangeDate == null || entry.getChangeDate().isAfter(maxChangeDate))) {
            maxChangeDate = entry.getChangeDate();
          }
        }

        from = to + 1;
        if (from > totalCount) {
          hasMore = false;
        }

      } catch (Exception e) {
        log.error("Error polling RNDG catalog at page from={}: {}", from, e.getMessage(), e);
        break;
      }
    }

    updatePollState(maxChangeDate, changedEntries.size());

    log.info("RNDG catalog poll complete. {} entries changed/inserted out of {} total.",
        changedEntries.size(), from - 1);
    return changedEntries;
  }

  /**
   * Fetch the facet summary from the RNDG catalog (topicCats + inspireThemes with counts), then enrich the result with
   * {@code recentlyUpdatedCategories} — the set of individual topic category names that have at least one entry whose changeDate falls within the
   * last 7 days, computed from our local database.
   */
  public Map<String, Object> fetchFacetSummary() {
    // 1. Upstream facets (live GeoNetwork call)
    Map<String, Object> result = new HashMap<>();
    result.put("topicCats", List.of());
    result.put("inspireThemes", List.of());
    try {
      String url = UriComponentsBuilder.fromHttpUrl(catalogBaseUrl)
          .queryParam("_content_type", "json")
          .queryParam("summaryOnly", "true")
          .queryParam("type", "dataset or series")
          .build()
          .toUriString();

      HttpHeaders headers = new HttpHeaders();
      headers.set(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);
      headers.set(HttpHeaders.USER_AGENT, USER_AGENT);
      HttpEntity<String> entity = new HttpEntity<>(headers);

      ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);

      if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
        JsonNode root = objectMapper.readTree(response.getBody());
        result = parseFacets(root);
      }
    } catch (Exception e) {
      log.error("Error fetching RNDG facet summary: {}", e.getMessage(), e);
    }

    // 2. Recently-updated categories from local DB (last 7 days)
    try {
      LocalDate since = LocalDate.now().minusDays(7);
      List<String> rawRows = catalogEntryRepository.findTopicCatsByChangeDateOnOrAfter(since);
      Set<String> recentCats = new LinkedHashSet<>();
      for (String row : rawRows) {
        for (String cat : row.split(",")) {
          String trimmed = cat.trim();
            if (!trimmed.isBlank()) {
                recentCats.add(trimmed);
            }
        }
      }
      result.put("recentlyUpdatedCategories", new ArrayList<>(recentCats));
    } catch (Exception e) {
      log.warn("Could not compute recently-updated categories: {}", e.getMessage());
      result.put("recentlyUpdatedCategories", List.of());
    }

    return result;
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private JsonNode fetchPage(int from, int to) throws Exception {
    String url = UriComponentsBuilder.fromHttpUrl(catalogBaseUrl)
        .queryParam("_content_type", "json")
        .queryParam("type", "dataset or series")
        .queryParam("sortBy", "changeDate")
        .queryParam("sortOrder", "reverse")
        .queryParam("fast", "index")   // returns indexed fields: topicCat, inspirethemewithac, changeDate, etc.
        .queryParam("from", from)
        .queryParam("to", to)
        .build()
        .toUriString();

    HttpHeaders headers = new HttpHeaders();
    headers.set(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);
    headers.set(HttpHeaders.USER_AGENT, USER_AGENT);
    HttpEntity<String> entity = new HttpEntity<>(headers);

    log.debug("Fetching RNDG catalog page: {}", url);
    ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
    log.debug("RNDG catalog page response: {}", response);
    if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
      return objectMapper.readTree(response.getBody());
    }
    return null;
  }

  private int parseTotalCount(JsonNode root) {
    JsonNode summary = root.path("summary");
    if (!summary.isMissingNode()) {
      return summary.path("@count").asInt(0);
    }
    return 0;
  }

  private List<RndgCatalogEntry> parseMetadataRecords(JsonNode root) {
    List<RndgCatalogEntry> entries = new ArrayList<>();
    JsonNode metadata = root.path("metadata");
    if (metadata.isMissingNode() || !metadata.isArray()) {
      // Single result may be an object instead of array
      if (!metadata.isMissingNode() && metadata.isObject()) {
        parseOneRecord(metadata).ifPresent(entries::add);
      }
      return entries;
    }
    for (JsonNode node : metadata) {
      parseOneRecord(node).ifPresent(entries::add);
    }
    return entries;
  }

  private Optional<RndgCatalogEntry> parseOneRecord(JsonNode node) {
    try {
      // With fast=index, uuid/id/schema live inside the nested geonet:info object.
      // changeDate, topicCat, inspirethemewithac and other indexed fields are at root.
      JsonNode gi = node.path("geonet:info");
      String uuid = textValue(gi, "uuid");
        if (uuid == null) {
            uuid = textValue(node, "uuid"); // fallback for non-fast responses
        }
      int geonetId = gi.path("id").asInt(node.path("id").asInt(0));
      String schemaId = textValue(gi, "schema");
      LocalDate createDt = parseDate(textValue(node, "creationDate"));
      LocalDate changeDt = parseDate(textValue(node, "changeDate")); // root-level in fast=index
      String source = textValue(node, "source");

      // Topic categories — can be string or array
      String topicCats = extractMultiValue(node, "topicCat");
      // INSPIRE theme URIs — field is "inspirethemewithac" with format "code|Label"
      String inspireUris = extractInspireUris(node);
      String orgName = textValue(node, "orgNameSNIG");
      // Title — try "title" first (fast=index), fall back to "defaultTitle"
      String title = firstNonNull(textValue(node, "title"), textValue(node, "defaultTitle"));
      // Abstract — try "abstract" first, fall back to "defaultAbstract"
      String defaultAbstract = firstNonNull(textValue(node, "abstract"), textValue(node, "defaultAbstract"));
      // Reference date — the dataset's own date, distinct from the metadata changeDate
      LocalDate referenceDate = parseDate(textValue(node, "referenceDate"));
      // WMS GetCapabilities URL — extracted from link field (OGC:WMS protocol)
      String wmsUrl = extractWmsUrl(node);

        if (uuid == null || changeDt == null) {
            return Optional.empty();
        }

      String snigUrl = "https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/" + uuid;

      return Optional.of(RndgCatalogEntry.builder()
          .uuid(uuid)
          .geonetworkId(geonetId)
          .schemaId(schemaId)
          .createDate(createDt)
          .changeDate(changeDt)
          .source(source)
          .topicCats(topicCats)
          .inspireThemeUris(inspireUris)
          .orgName(orgName)
          .snigUrl(snigUrl)
          .title(title)
          .defaultAbstract(defaultAbstract)
          .referenceDate(referenceDate)
          .wmsUrl(wmsUrl)
          .build());
    } catch (Exception e) {
      log.warn("Failed to parse RNDG catalog record: {}", e.getMessage());
      return Optional.empty();
    }
  }

  /**
   * Persist {@code incoming} only when it is a new record or when at least one field differs from the stored version (content-based change
   * detection).
   *
   * @return the saved entity wrapped in Optional when a change was detected and persisted; {@link Optional#empty()} when the record already exists
   * and nothing has changed
   */
  private Optional<RndgCatalogEntry> upsertIfChanged(RndgCatalogEntry incoming) {
    Optional<RndgCatalogEntry> existing = catalogEntryRepository.findByUuid(incoming.getUuid());
    if (existing.isPresent()) {
      RndgCatalogEntry e = existing.get();
      if (!hasChanged(e, incoming)) {
        return Optional.empty(); // nothing to do
      }
      e.setChangeDate(incoming.getChangeDate());
      e.setTopicCats(incoming.getTopicCats());
      e.setInspireThemeUris(incoming.getInspireThemeUris());
      e.setOrgName(incoming.getOrgName());
      e.setSchemaId(incoming.getSchemaId());
      e.setSource(incoming.getSource());
        if (incoming.getTitle() != null) {
            e.setTitle(incoming.getTitle());
        }
        if (incoming.getDefaultAbstract() != null) {
            e.setDefaultAbstract(incoming.getDefaultAbstract());
        }
        if (incoming.getReferenceDate() != null) {
            e.setReferenceDate(incoming.getReferenceDate());
        }
        if (incoming.getSnigUrl() != null) {
            e.setSnigUrl(incoming.getSnigUrl());
        }
        if (incoming.getWmsUrl() != null) {
            e.setWmsUrl(incoming.getWmsUrl());
        }
      return Optional.of(catalogEntryRepository.save(e));
    } else {
      return Optional.of(catalogEntryRepository.save(incoming));
    }
  }

  /**
   * Returns {@code true} when any tracked metadata field in {@code incoming} differs from the stored {@code existing} value. All fields are compared
   * so that changes not reflected in changeDate are still detected.
   */
  private boolean hasChanged(RndgCatalogEntry existing, RndgCatalogEntry incoming) {
    return !Objects.equals(existing.getChangeDate(), incoming.getChangeDate())
        || !Objects.equals(existing.getReferenceDate(), incoming.getReferenceDate())
        || !Objects.equals(existing.getTitle(), incoming.getTitle())
        || !Objects.equals(existing.getDefaultAbstract(), incoming.getDefaultAbstract())
        || !Objects.equals(existing.getTopicCats(), incoming.getTopicCats())
        || !Objects.equals(existing.getInspireThemeUris(), incoming.getInspireThemeUris())
        || !Objects.equals(existing.getOrgName(), incoming.getOrgName())
        || !Objects.equals(existing.getSchemaId(), incoming.getSchemaId())
        || !Objects.equals(existing.getSource(), incoming.getSource())
        || !Objects.equals(existing.getWmsUrl(), incoming.getWmsUrl());
  }

  private static String firstNonNull(String... values) {
    for (String v : values) {
        if (v != null && !v.isBlank()) {
            return v;
        }
    }
    return null;
  }

  private void updatePollState(LocalDate lastChangeDate, int entriesFetched) {
    RndgPollState state = pollStateRepository.getState();
    if (state == null) {
      state = RndgPollState.builder()
          .id(1)
          .lastPollAt(LocalDateTime.now())
          .lastChangeDate(lastChangeDate)
          .entriesFetched(entriesFetched)
          .build();
    } else {
      state.setLastPollAt(LocalDateTime.now());
      state.setLastChangeDate(lastChangeDate);
      state.setEntriesFetched(entriesFetched);
    }
    pollStateRepository.save(state);
  }

  private Map<String, Object> parseFacets(JsonNode root) {
    Map<String, Object> result = new HashMap<>();

    // The qi response is a JSON array; the summary object is the first element.
    // e.g. [{"@count":"4541","topicCats":[...],"inspireThemesURI":[...],...}]
    JsonNode summary = root.isArray() && root.size() > 0 ? root.get(0) : root;

    result.put("topicCats", parseDimension(summary, "topicCats"));
    // The key for INSPIRE theme URIs is "inspireThemesURI", not "inspireThemes"
    result.put("inspireThemes", parseDimension(summary, "inspireThemesURI"));
    return result;
  }

  private List<Map<String, Object>> parseDimension(JsonNode summary, String key) {
    List<Map<String, Object>> items = new ArrayList<>();
    JsonNode dim = summary.path(key);
      if (dim.isMissingNode() || dim.isNull()) {
          return items;
      }

    // Each element: {"@count":"2161","@name":"planningCadastre","@label":"Planeamento e Cadastro"}
    if (dim.isArray()) {
      for (JsonNode item : dim) {
        Map<String, Object> m = new HashMap<>();
        m.put("name", item.path("@name").asText());
        m.put("label", item.path("@label").asText(item.path("@name").asText()));
        m.put("count", item.path("@count").asInt(0));
        items.add(m);
      }
    } else if (dim.isObject()) {
      Map<String, Object> m = new HashMap<>();
      m.put("name", dim.path("@name").asText());
      m.put("label", dim.path("@label").asText(dim.path("@name").asText()));
      m.put("count", dim.path("@count").asInt(0));
      items.add(m);
    }
    return items;
  }

  /**
   * Reads the "inspirethemewithac" field (returned by fast=index) which has the format "code|Label" (e.g. "el|Altitude") and converts it to the
   * standard INSPIRE URI "http://inspire.ec.europa.eu/theme/{code}". Handles both string and array values.
   */
  private String extractInspireUris(JsonNode node) {
    JsonNode val = node.path("inspirethemewithac");
      if (val.isMissingNode() || val.isNull()) {
          return null;
      }
    List<String> uris = new ArrayList<>();
    if (val.isArray()) {
      for (JsonNode v : val) {
        String code = v.asText().split("\\|")[0].trim();
          if (!code.isBlank()) {
              uris.add("http://inspire.ec.europa.eu/theme/" + code);
          }
      }
    } else {
      String code = val.asText().split("\\|")[0].trim();
        if (!code.isBlank()) {
            uris.add("http://inspire.ec.europa.eu/theme/" + code);
        }
    }
    return uris.isEmpty() ? null : String.join(",", uris);
  }

  private String extractMultiValue(JsonNode node, String field) {
    JsonNode val = node.path(field);
      if (val.isMissingNode()) {
          return null;
      }
    if (val.isArray()) {
      List<String> values = new ArrayList<>();
        for (JsonNode v : val) {
            values.add(v.asText());
        }
      return String.join(",", values);
    }
    return val.asText();
  }

  /**
   * Extracts the WMS GetCapabilities URL from the RNDG "link" field.
   * <p>
   * The link field is an array of pipe-delimited strings with format: {@code title|description|url|protocol|content-type|group}
   * <p>
   * WMS entries have protocol "OGC:WMS" at position 3 (0-indexed). The URL at position 2 is the GetCapabilities endpoint.
   *
   * @param node the JSON node containing the RNDG metadata record
   * @return the WMS GetCapabilities URL, or null if not found
   */
  private String extractWmsUrl(JsonNode node) {
    JsonNode linkNode = node.path("link");
      if (linkNode.isMissingNode() || linkNode.isNull()) {
          return null;
      }

    // Handle both array and single-value cases
    if (linkNode.isArray()) {
      for (JsonNode link : linkNode) {
        String url = parseWmsFromLink(link.asText());
          if (url != null) {
              return url;
          }
      }
    } else {
      return parseWmsFromLink(linkNode.asText());
    }
    return null;
  }

  /**
   * Parses a single pipe-delimited link entry and returns the URL if it is a WMS link. Format:
   * {@code title|description|url|protocol|content-type|group}
   */
  private String parseWmsFromLink(String linkEntry) {
      if (linkEntry == null || linkEntry.isBlank()) {
          return null;
      }
    String[] parts = linkEntry.split("\\|");
    if (parts.length >= 4) {
      String protocol = parts[3].trim();
      if ("OGC:WMS".equalsIgnoreCase(protocol)) {
        String url = parts[2].trim();
        if (!url.isBlank()) {
          return url;
        }
      }
    }
    return null;
  }

  private String textValue(JsonNode node, String field) {
    JsonNode val = node.path(field);
    return val.isMissingNode() || val.isNull() ? null : val.asText();
  }

  private LocalDate parseDate(String dateStr) {
      if (dateStr == null || dateStr.isBlank()) {
          return null;
      }
    try {
      // Handle both "2024-01-15" and "2024-01-15T10:30:00Z" formats
        if (dateStr.length() > 10) {
            dateStr = dateStr.substring(0, 10);
        }
      return LocalDate.parse(dateStr);
    } catch (Exception e) {
      log.debug("Failed to parse date: {}", dateStr);
      return null;
    }
  }
}
