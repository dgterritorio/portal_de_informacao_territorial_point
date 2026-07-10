package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.entity.RndgCatalogEntry;
import pt.gov.dgt.point.rest.entity.RndgPollState;
import pt.gov.dgt.point.rest.repository.RndgCatalogEntryRepository;
import pt.gov.dgt.point.rest.repository.RndgPollStateRepository;
import pt.gov.dgt.point.rest.service.RndgAlertTriggerService;
import pt.gov.dgt.point.rest.service.RndgCatalogPollerService;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REST controller for RNDG catalog data.
 * Exposes facets (topic categories + INSPIRE themes) and catalog entries.
 */
@RestController
@RequestMapping("/api/v1/rndg")
@RequiredArgsConstructor
@Slf4j
public class RndgCatalogController {

    private static final String DEFAULT_SORT_PROPERTY = "change_date";

    private final RndgCatalogPollerService rndgCatalogPollerService;
    private final RndgCatalogEntryRepository rndgCatalogEntryRepository;
    private final RndgPollStateRepository rndgPollStateRepository;
    private final RndgAlertTriggerService rndgAlertTriggerService;

    @Value("${rndg.test-alerts.enabled:false}")
    private boolean testAlertsEnabled;

    /**
     * Get facet summary (topic categories + INSPIRE themes with counts)
     * from the SNIG catalog. This is fetched live from the upstream API.
     */
    @GetMapping("/facets")
    public ResponseEntity<Map<String, Object>> getFacets() {
        log.info("Fetching RNDG facet summary");
        Map<String, Object> facets = rndgCatalogPollerService.fetchFacetSummary();
        return ResponseEntity.ok(facets);
    }

    /**
     * Get locally stored catalog entries with optional filtering.
     * <p>
     * Sort properties from the frontend (camelCase Java property names) are translated
     * to database column names (snake_case) because native SQL queries do not perform
     * this translation automatically. Only JPQL queries would handle this.
     */
    @GetMapping("/entries")
    public ResponseEntity<Page<RndgCatalogEntry>> getEntries(
            @RequestParam(required = false) String topicCat,
            @RequestParam(required = false) String inspireThemeUri,
            @RequestParam(required = false) String query,
            @PageableDefault(size = 20) Pageable pageable) {

        log.info("Fetching RNDG entries. topicCat={}, inspireThemeUri={}, query={}", topicCat, inspireThemeUri, query);
        Pageable translatedPageable = translateSortProperties(pageable);
        Page<RndgCatalogEntry> entries = rndgCatalogEntryRepository.findByFilters(topicCat, inspireThemeUri, query, translatedPageable);
        return ResponseEntity.ok(entries);
    }

    /**
     * Translates camelCase Java property names to snake_case database column names
     * for use with native SQL queries.
     * <p>
     * If no sort is specified, defaults to change_date DESC.
     */
    private Pageable translateSortProperties(Pageable pageable) {
        Sort sort = pageable.getSort();
        if (sort.isUnsorted()) {
            sort = Sort.by(DEFAULT_SORT_PROPERTY).descending();
        } else {
            sort = Sort.by(sort.stream()
                    .map(order -> new Sort.Order(order.getDirection(), toSnakeCase(order.getProperty())))
                    .toList());
        }
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }

    /**
     * Converts a camelCase string to snake_case.
     * Handles known Java property names from RndgCatalogEntry entity.
     */
    private static String toSnakeCase(String camelCase) {
        if (camelCase == null || camelCase.isEmpty()) {
            return camelCase;
        }
        // Handle known property mappings explicitly for clarity and safety
        return switch (camelCase) {
            case "changeDate" -> "change_date";
            case "createDate" -> "create_date";
            case "geonetworkId" -> "geonetwork_id";
            case "schemaId" -> "schema_id";
            case "topicCats" -> "topic_cats";
            case "inspireThemeUris" -> "inspire_theme_uris";
            case "orgName" -> "org_name";
            case "referenceDate" -> "reference_date";
            case "snigUrl" -> "snig_url";
            case "wmsUrl" -> "wms_url";
            case "defaultAbstract" -> "default_abstract";
            case "firstSeenAt" -> "first_seen_at";
            case "updatedAt" -> "updated_at";
            // Properties that are already snake_case or don't need translation
            default -> camelCase;
        };
    }

    /**
     * Return the current RNDG poll state (last poll timestamp, last change date, entries fetched).
     */
    @GetMapping("/poll-state")
    public ResponseEntity<RndgPollState> getPollState() {
        log.info("Fetching RNDG poll state");
        RndgPollState state = rndgPollStateRepository.getState();
        if (state == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(state);
    }

    /**
     * Return the INSPIRE theme URIs that appear in catalog entries belonging to a given topic category.
     * Used by the frontend to filter the INSPIRE themes dropdown when a topic category is selected.
     * Returns an empty list when no topicCat is provided (frontend interprets this as "show all").
     */
    @GetMapping("/inspire-themes")
    public ResponseEntity<Map<String, Integer>> getInspireThemesForTopic(
            @RequestParam(required = false) String topicCat) {
        if (topicCat == null || topicCat.isBlank()) {
            return ResponseEntity.ok(Map.of());
        }
        List<String> rawValues = rndgCatalogEntryRepository.findInspireThemeUrisByTopicCat(topicCat);
        // Each rawValue is a comma-separated list of URIs from one catalog entry.
        // Count how many entries reference each URI within this topic category.
        Map<String, Integer> uriCounts = new LinkedHashMap<>();
        for (String raw : rawValues) {
            for (String uri : raw.split(",")) {
                String trimmed = uri.trim();
                if (!trimmed.isBlank()) uriCounts.merge(trimmed, 1, Integer::sum);
            }
        }
        return ResponseEntity.ok(uriCounts);
    }

    /**
     * Trigger a manual poll of the RNDG catalog immediately.
     * The poll runs asynchronously — this endpoint returns 202 Accepted right away
     * so the caller is not blocked while thousands of records are fetched.
     * The frontend should watch GET /poll-state for progress.
     */
    @PostMapping("/poll")
    public ResponseEntity<Map<String, Object>> triggerPoll() {
        log.info("Manual RNDG poll triggered from backoffice — running async");
        rndgCatalogPollerService.pollAndStoreAsync();
        return ResponseEntity.accepted().body(Map.of("status", "processing"));
    }

    /**
     * Test endpoint: fire alert notifications for specific catalog entries without
     * waiting for a real upstream change.
     * <p>
     * Requires ADMIN role and must be explicitly enabled via
     * {@code rndg.test-alerts.enabled=true} (env: {@code RNDG_TEST_ALERTS_ENABLED=true}).
     * Disabled by default — never enable in production.
     * </p>
     *
     * @param uuids optional list of entry UUIDs to simulate changes for;
     *              if omitted or empty, all locally stored entries are used
     */
    @PostMapping("/test-alerts")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN')")
    public ResponseEntity<Map<String, Object>> triggerTestAlerts(
            @RequestBody(required = false) List<String> uuids) {

        if (!testAlertsEnabled) {
            log.warn("Test-alerts endpoint called but rndg.test-alerts.enabled=false — rejecting");
            return ResponseEntity.status(404).body(Map.of(
                    "error", "This endpoint is disabled. Set rndg.test-alerts.enabled=true to activate it."));
        }

        List<RndgCatalogEntry> entries;
        if (uuids == null || uuids.isEmpty()) {
            entries = rndgCatalogEntryRepository.findAll();
            log.info("Test-alerts: using all {} stored entries", entries.size());
        } else {
            entries = rndgCatalogEntryRepository.findByUuidIn(uuids);
            log.info("Test-alerts: resolved {}/{} requested UUIDs", entries.size(), uuids.size());
        }

        if (entries.isEmpty()) {
            return ResponseEntity.ok(Map.of("triggered", 0, "message", "No matching entries found."));
        }

        rndgAlertTriggerService.triggerAlertsForChangedEntries(entries);
        return ResponseEntity.ok(Map.of("triggered", entries.size()));
    }
}

