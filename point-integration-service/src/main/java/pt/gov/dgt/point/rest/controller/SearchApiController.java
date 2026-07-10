package pt.gov.dgt.point.rest.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.service.SearchApiService;

/**
 * REST controller for SNIG (Sistema Nacional de Informação Geográfica) API integration.
 * Forwards requests to the DGTerritório SNIG API.
 * <p>
 * The service layer applies graceful degradation: when the SNIG API returns an error,
 * empty results are returned instead of propagating the exception. Therefore this controller
 * simply delegates to the service and returns whatever it provides.
 */
@Slf4j
@RestController
@RequestMapping("/api/ogc")
@RequiredArgsConstructor
public class SearchApiController {

    private final SearchApiService searchApiService;

    /**
     * Search SNIG metadata records using the suggestsnig endpoint.
     * Fixed params: field=anylightsnig, sortBy=STARTSWITHFIRST.
     *
     * @param query       Free-text search query
     * @param filterField Property to filter on (default: "type")
     * @param filterValue Filter value (default: "dataset+or+series")
     * @param rows        Maximum number of results (default: 10)
     * @param start       Pagination offset (default: 0)
     * @return Suggestions from SNIG, or empty results on failure
     */
    @GetMapping("/search")
    public ResponseEntity<?> search(
            @RequestParam(required = false) String query,
            @RequestParam(required = false, defaultValue = "type") String filterField,
            @RequestParam(required = false, defaultValue = "dataset+or+series") String filterValue,
            @RequestParam(required = false, defaultValue = "10") Integer rows,
            @RequestParam(required = false, defaultValue = "0") Integer start
    ) {
        log.debug("Received SNIG suggest request - query: {}, filterField: {}, filterValue: {}, rows: {}, start: {}",
                query, filterField, filterValue, rows, start);

        var result = searchApiService.suggestSnig(query, filterField, filterValue, rows, start);
        return ResponseEntity.ok(result);
    }

    /**
     * Search SNIG vocabulary/thesaurus terms for autocomplete.
     * Supports autocomplete via per-query caching.
     *
     * @param query     Search term
     * @param thesaurus Thesaurus to search (default: "external.place.regions")
     * @param type      Match type (default: "CONTAINS")
     * @param rows      Maximum number of results (default: 200)
     * @param lang      Language code (default: "por")
     * @return Matching vocabulary terms from SNIG, or empty results on failure
     */
    @GetMapping("/vocabularies")
    public ResponseEntity<?> searchVocabularies(
            @RequestParam(required = false) String query,
            @RequestParam(required = false, defaultValue = "external.place.regions") String thesaurus,
            @RequestParam(required = false, defaultValue = "CONTAINS") String type,
            @RequestParam(required = false, defaultValue = "200") Integer rows,
            @RequestParam(required = false, defaultValue = "por") String lang
    ) {
        log.debug("Received SNIG vocabularies request - query: {}, thesaurus: {}, type: {}, rows: {}, lang: {}",
                query, thesaurus, type, rows, lang);

        var result = searchApiService.searchVocabularies(query, thesaurus, type, rows, lang);
        return ResponseEntity.ok(result);
    }

    /**
     * Search SNIG vocabulary/thesaurus terms (alias for /vocabularies, kept for backward compatibility).
     *
     * @param query Search term
     * @param lang  Language code (default: "por")
     * @return Matching vocabulary terms from SNIG, or empty results on failure
     */
    @GetMapping("/queryables")
    public ResponseEntity<?> getQueryables(
            @RequestParam(required = false) String query,
            @RequestParam(required = false, defaultValue = "por") String lang
    ) {
        log.debug("Received queryables request - query: {}, lang: {}", query, lang);

        var result = searchApiService.searchVocabularies(query, "external.place.regions", "CONTAINS", 200, lang);
        return ResponseEntity.ok(result);
    }

    /**
     * Search SNIG metadata records using the q endpoint.
     * Fixed params: _content_type=json, fast=index, resultType=details, type=dataset+or+series.
     *
     * @param anysnig  Free-text search query
     * @param geometry Region URI prefixed with "region:", e.g. "region:http://id.igeo.pt/..."
     * @param facetQ   Facet filter in format "dimensionName/value", e.g. "topicCat/environment"
     * @param from     First result (1-based, default 1)
     * @param to       Last result (default 100)
     * @param sortBy   Sort field (default "referenceDateOrd")
     * @return SNIG JSON response with a "metadata" array, or empty metadata on failure
     */
    @GetMapping("/results")
    public ResponseEntity<?> results(
            @RequestParam(required = false) String anysnig,
            @RequestParam(required = false) String geometry,
            @RequestParam(required = false) String facetQ,
            @RequestParam(required = false, defaultValue = "1") Integer from,
            @RequestParam(required = false, defaultValue = "100") Integer to,
            @RequestParam(required = false, defaultValue = "referenceDateOrd") String sortBy
    ) {
        log.debug("Received SNIG search request - anysnig: {}, geometry: {}, facetQ: {}, from: {}, to: {}, sortBy: {}",
                anysnig, geometry, facetQ, from, to, sortBy);

        var result = searchApiService.searchSnig(anysnig, geometry, facetQ, from, to, sortBy);
        return ResponseEntity.ok(result);
    }

    /**
     * Fetch category facets (topicCat and inspireThemeURI) from the SNIG catalog.
     * Delegates to SearchApiService which calls SNIG /rndg/srv/por/q with minimal
     * parameters to retrieve only the summary/dimension facet data.
     * <p>
     * When a non-empty facetQ is provided, the SNIG API returns facet counts scoped to
     * the filtered result set, allowing the filter panel to show updated counts after
     * a subcategory is selected.
     *
     * @param facetQ optional facet query string to scope the category counts (e.g. "topicCat/environment");
     *               when null or empty, returns unfiltered category counts
     * @return Category facets containing topicCat and inspireThemeURI entries, or empty map on failure
     */
    @GetMapping("/categories")
    public ResponseEntity<?> categories(@RequestParam(required = false) String facetQ) {
        log.debug("Received SNIG categories request with facetQ: {}", facetQ);
        var result = searchApiService.fetchCategories(facetQ);
        return ResponseEntity.ok(result);
    }

    /**
     * Health check endpoint for OGC API integration
     *
     * @return Health status
     */
    @GetMapping("/health")
    public ResponseEntity<java.util.Map<String, Object>> health() {
        java.util.Map<String, Object> health = new java.util.LinkedHashMap<>();
        health.put("status", "UP");
        health.put("service", "OGC API Integration");
        health.put("timestamp", System.currentTimeMillis());
        return ResponseEntity.ok(health);
    }

    /**
     * Proxy endpoint to fetch external URLs (e.g., WMS GetCapabilities)
     * This helps avoid CORS issues when fetching from external services
     *
     * @param url The URL to proxy
     * @return The response from the proxied URL, or empty body on failure
     */
    @GetMapping("/proxy")
    public ResponseEntity<String> proxy(@RequestParam String url) {
        log.debug("Proxying request to: {}", url);

        String response = searchApiService.proxyRequest(url);
        if (response == null || response.isEmpty()) {
            return ResponseEntity.ok()
                .header("Content-Type", "application/xml")
                .body("");
        }
        return ResponseEntity.ok()
            .header("Content-Type", "application/xml")
            .body(response);
    }
}