package pt.gov.dgt.point.rest.service;

import static org.springframework.http.MediaType.APPLICATION_JSON_VALUE;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Service for forwarding requests to the SNIG (Sistema Nacional de Informação Geográfica) API.
 * Results are cached in Redis to reduce load on the external API.
 * <p>
 * All methods apply graceful degradation: when the SNIG API returns an error,
 * the exception is caught at this boundary, logged at WARN level, and an empty
 * result is returned so the caller can degrade gracefully instead of receiving an error.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SearchApiService {

  public static final String SERVICE_1_0 = "PoInT-Integration-Service/1.0";

  private static final String CATEGORIES_BUCKET = "s101";
  private static final String CATEGORIES_RESULT_TYPE = "details";
  private static final String CATEGORIES_SORT_BY = "referenceDateOrd";
  private static final String CATEGORIES_TYPE = "dataset+or+series";
  private static final String CATEGORIES_FROM = "1";
  private static final String CATEGORIES_TO = "20";

  private static final String CATEGORY_KEY = "category";
  private static final String AT_VALUE = "@value";
  private static final String AT_LABEL = "@label";
  private static final String AT_COUNT = "@count";
  private static final String AT_NAME = "@name";
  @Value("${snig.api.base-url:https://snig.dgterritorio.gov.pt}")
  private String snigApiBaseUrl;

  private final RestTemplate restTemplate;

  /**
   * Search SNIG metadata records using the suggestsnig endpoint.
   * Results are cached in Redis with key: "snigSuggest::{query}::{filterField}::{filterValue}::{rows}::{start}"
   * Cache expires after 1 hour (configured in RedisCacheConfig).
   *
   * @param query       Free-text search query
   * @param filterField Property to filter on (e.g. "type")
   * @param filterValue Filter value (e.g. "dataset+or+series")
   * @param rows        Maximum number of results
   * @param start       Offset for pagination
   * @return Raw response from SNIG suggestsnig endpoint, or empty map on failure
   */
  @Cacheable(value = "snigSuggest", key = "#query + '::' + #filterField + '::' + #filterValue + '::' + #rows + '::' + #start", unless = "#result == null")
  public Object suggestSnig(String query, String filterField, String filterValue, Integer rows, Integer start) {
    log.debug("Calling SNIG suggestsnig - query: {}, filterField: {}, filterValue: {}, rows: {}, start: {}",
        query, filterField, filterValue, rows, start);
    try {
      UriComponentsBuilder builder = UriComponentsBuilder
          .fromHttpUrl(snigApiBaseUrl + "/rndg/srv/por/suggestsnig");

      builder.queryParam("field", "anylightsnig");
      builder.queryParam("sortBy", "STARTSWITHFIRST");

      if (query != null && !query.trim().isEmpty()) {
        builder.queryParam("q", query);
      }
      if (filterField != null && !filterField.trim().isEmpty()) {
        builder.queryParam("filterField", filterField);
      }
      if (filterValue != null && !filterValue.trim().isEmpty()) {
        builder.queryParam("filterValue", filterValue);
      }
      if (rows != null) {
        builder.queryParam("rows", rows);
      }
      if (start != null) {
        builder.queryParam("start", start);
      }

      String url = builder.toUriString();
      HttpHeaders headers = new HttpHeaders();
      headers.set(HttpHeaders.ACCEPT, APPLICATION_JSON_VALUE);
      headers.set(HttpHeaders.USER_AGENT, SERVICE_1_0);
      HttpEntity<String> entity = new HttpEntity<>(headers);

      log.debug("Forwarding suggest request to SNIG: {}", url);
      var response = restTemplate.exchange(url, HttpMethod.GET, entity, Object.class);

      log.info("SNIG suggestsnig response status: {}", response.getStatusCode());
      if (log.isDebugEnabled()) {
        log.debug("SNIG suggestsnig response body: {}", response.getBody());
      }
      return response.getBody();
    } catch (Exception e) {
      log.warn("SNIG suggestsnig call failed, returning empty results - query: {}", query, e);
      return Collections.emptyMap();
    }
  }

  /**
   * Search SNIG vocabulary/thesaurus terms. Supports autocomplete with per-query caching.
   * Results are cached in Redis with key: "snigVocabularies::{query}::{thesaurus}::{type}::{rows}::{lang}"
   * Cache expires after 1 hour (configured in RedisCacheConfig).
   *
   * @param query     Search term for vocabulary lookup
   * @param thesaurus Thesaurus to search (e.g. "external.place.regions")
   * @param type      Match type (e.g. "CONTAINS")
   * @param rows      Maximum number of results (default: 200)
   * @param lang      Language code (e.g. "por")
   * @return Raw response from SNIG vocabularies/search endpoint, or empty map on failure
   */
  @Cacheable(value = "snigVocabularies", key = "#query + '::' + #thesaurus + '::' + #type + '::' + #rows + '::' + #lang", unless = "#result == null")
  public Object searchVocabularies(String query, String thesaurus, String type, Integer rows, String lang) {
    log.debug("Calling SNIG vocabularies search - query: {}, thesaurus: {}, type: {}, rows: {}, lang: {}",
        query, thesaurus, type, rows, lang);
    try {
      UriComponentsBuilder builder = UriComponentsBuilder
          .fromHttpUrl(snigApiBaseUrl + "/rndg/srv/api/registries/vocabularies/search");

      if (type != null && !type.trim().isEmpty()) {
        builder.queryParam("type", type);
      }
      if (thesaurus != null && !thesaurus.trim().isEmpty()) {
        builder.queryParam("thesaurus", thesaurus);
      }
      if (rows != null) {
        builder.queryParam("rows", rows);
      }
      if (query != null && !query.trim().isEmpty()) {
        builder.queryParam("q", query.replace(" ", "+"));
        builder.queryParam("uri", "*QUERY*");
      }
      if (lang != null && !lang.trim().isEmpty()) {
        builder.queryParam("lang", lang);
      }

      String url = builder.toUriString();
      HttpHeaders headers = new HttpHeaders();
      headers.set(HttpHeaders.ACCEPT, APPLICATION_JSON_VALUE);
      headers.set(HttpHeaders.USER_AGENT, SERVICE_1_0);
      HttpEntity<String> entity = new HttpEntity<>(headers);

      log.debug("Forwarding vocabularies request to SNIG: {}", url);
      var response = restTemplate.exchange(url, HttpMethod.GET, entity, Object.class);

      log.info("SNIG vocabularies response status: {}", response.getStatusCode());
      if (log.isDebugEnabled()) {
        log.debug("SNIG vocabularies response body: {}", response.getBody());
      }
      return response.getBody();
    } catch (Exception e) {
      log.warn("SNIG vocabularies call failed, returning empty results - query: {}", query, e);
      return Collections.emptyMap();
    }
  }

  /**
   * Execute a full-text + geometry search against the SNIG catalog.
   * Results are cached in Redis with key: "snigSearch::{anysnig}::{geometry}::{facetQ}::{from}::{to}::{sortBy}"
   * Cache expires after 1 hour (configured in RedisCacheConfig).
   *
   * @param anysnig  Free-text search term (maps to the "O quê?" field)
   * @param geometry Region URI for geographic filter, e.g. "region:http://id.igeo.pt/..."
   * @param facetQ   Facet filter in format "dimensionName/value", e.g. "topicCat/environment"
   * @param from     First result (1-based, default 1)
   * @param to       Last result (default 20)
   * @param sortBy   Sort field (default "referenceDateOrd")
   * @return Raw JSON response from SNIG /por/q endpoint, or empty metadata response on failure
   */
  @Cacheable(value = "snigSearch", key = "#anysnig + '::' + #geometry + '::' + #facetQ + '::' + #from + '::' + #to + '::' + #sortBy", unless = "#result == null")
  public Object searchSnig(String anysnig, String geometry, String facetQ, Integer from, Integer to, String sortBy) {
    log.debug("Calling SNIG search - anysnig: {}, geometry: {}, facetQ: {}, from: {}, to: {}, sortBy: {}",
        anysnig, geometry, facetQ, from, to, sortBy);
    try {
      UriComponentsBuilder builder = UriComponentsBuilder
          .fromHttpUrl(snigApiBaseUrl + "/rndg/srv/por/q");

      builder.queryParam("_content_type", "json");
      builder.queryParam("fast", "index");
      builder.queryParam("resultType", "details");
      builder.queryParam("type", "dataset+or+series");

      if (anysnig != null && !anysnig.trim().isEmpty()) {
        builder.queryParam("anysnig", anysnig);
      }
      if (geometry != null && !geometry.trim().isEmpty()) {
        builder.queryParam("geometry", geometry);
      }
      if (facetQ != null && !facetQ.trim().isEmpty()) {
        // Multiple facet filters are joined by "&" on the frontend.
        // SNIG expects each filter as a separate facet.q parameter.
        for (String part : facetQ.split("&")) {
          if (!part.trim().isEmpty()) {
            builder.queryParam("facet.q", part.trim());
          }
        }
      }
      if (from != null) {
        builder.queryParam("from", from);
      }
      if (to != null) {
        builder.queryParam("to", to);
      }
      if (sortBy != null && !sortBy.trim().isEmpty()) {
        builder.queryParam("sortBy", sortBy);
      }

      String url = builder.build().encode().toUriString();
      HttpHeaders headers = new HttpHeaders();
      headers.set(HttpHeaders.ACCEPT, APPLICATION_JSON_VALUE);
      headers.set(HttpHeaders.USER_AGENT, SERVICE_1_0);
      HttpEntity<String> entity = new HttpEntity<>(headers);

      log.debug("Forwarding search request to SNIG: {}", url);
      var response = restTemplate.exchange(url, HttpMethod.GET, entity, Object.class);

      log.info("SNIG search response status: {}", response.getStatusCode());
      if (log.isDebugEnabled()) {
        log.debug("SNIG search response body: {}", response.getBody());
      }
      return response.getBody();
    } catch (Exception e) {
      log.warn("SNIG search call failed, returning empty results - anysnig: {}", anysnig, e);
      return Map.of(
          "metadata", Collections.emptyList(),
          "@type", "metadata",
          "@total", 0
      );
    }
  }

  /**
   * Proxy a request to an external URL This is useful for avoiding CORS issues when fetching WMS capabilities Results are cached in Redis with key:
   * "ogcProxy::{url}" Cache expires after 1 hour (configured in RedisCacheConfig)
   *
   * @param url The URL to proxy
   * @return The response body as a string, or empty string on failure
   */
  @Cacheable(value = "ogcProxy", key = "#url", unless = "#result == null")
  public String proxyRequest(String url) {
    try {
      log.info("Proxying request to: {}", url);

      // Set headers
      HttpHeaders headers = new HttpHeaders();
      headers.set("Accept", "application/xml, text/xml, */*");
      headers.set("Accept-Charset", "UTF-8, ISO-8859-1");
      headers.set("User-Agent", SERVICE_1_0);

      HttpEntity<String> entity = new HttpEntity<>(headers);

      // Make the request as byte array to handle encoding properly
      ResponseEntity<byte[]> response = restTemplate.exchange(
          url,
          HttpMethod.GET,
          entity,
          byte[].class
      );

      log.info("Proxy response status: {}", response.getStatusCode());

      // Get the response body as bytes
      byte[] responseBody = response.getBody();
      if (responseBody == null) {
        return null;
      }

      // Try to detect encoding from Content-Type header
      String contentType = response.getHeaders().getFirst("Content-Type");
      String charset = "UTF-8"; // Default to UTF-8

      if (contentType != null && contentType.toLowerCase().contains("charset=")) {
        String[] parts = contentType.split("charset=");
        if (parts.length > 1) {
          charset = parts[1].split(";")[0].trim();
        }
      }

      // Convert bytes to string using detected or default charset
      String result;
      try {
        result = new String(responseBody, charset);
      } catch (Exception e) {
        // If charset fails, try ISO-8859-1 (common for Portuguese WMS services)
        log.warn("Failed to decode with charset {}, trying ISO-8859-1", charset);
        result = new String(responseBody, "ISO-8859-1");
      }

      // If the XML declares a different encoding, re-encode it
      if (result.contains("<?xml") && result.contains("encoding=")) {
        String declaredEncoding = result.substring(result.indexOf("encoding=\"") + 10);
        declaredEncoding = declaredEncoding.substring(0, declaredEncoding.indexOf("\""));

        if (!declaredEncoding.equalsIgnoreCase("UTF-8") && !declaredEncoding.equalsIgnoreCase(charset)) {
          log.info("Re-encoding from {} to UTF-8", declaredEncoding);
          try {
            result = new String(responseBody, declaredEncoding);
          } catch (Exception e) {
            log.warn("Failed to re-encode from {}", declaredEncoding);
          }
        }
      }

      return result;

    } catch (Exception e) {
      log.warn("Proxy request failed, returning empty string - url: {}", url, e);
      return "";
    }
  }

  /**
   * Fetch category facets from the SNIG catalog.
   * Calls the SNIG /rndg/srv/por/q endpoint with minimal parameters (from=1, to=1)
   * to retrieve only the summary/dimension data, then extracts the topicCat and
   * inspireThemeURI facets into a structured response.
   * <p>
   * When a non-empty facetQ is provided, the SNIG API returns facet counts scoped to
   * the filtered result set, allowing the filter panel to show updated counts after
   * a subcategory is selected.
   * <p>
   * Results are cached in Redis with key "snigCategories::{facetQ}" (6-hour TTL configured in RedisCacheConfig).
   *
   * @param facetQ optional facet query string to scope the category counts (e.g. "topicCat/environment");
   *               when null or empty, returns unfiltered category counts
   * @return Map containing facet dimension lists, or empty map on failure
   */
  @Cacheable(value = "snigCategories", key = "#facetQ ?: ''", unless = "#result == null || #result.isEmpty()")
  public Object fetchCategories(String facetQ) {
    log.debug("Fetching category facets from SNIG with facetQ: {}", facetQ);
    try {
      UriComponentsBuilder builder = UriComponentsBuilder
          .fromHttpUrl(snigApiBaseUrl + "/rndg/srv/por/q");
      builder.queryParam("_content_type", "json");
      builder.queryParam("fast", "index");
      builder.queryParam("from", CATEGORIES_FROM);
      builder.queryParam("to", CATEGORIES_TO);
      builder.queryParam("bucket", CATEGORIES_BUCKET);
      if (facetQ != null && !facetQ.trim().isEmpty()) {
        for (String part : facetQ.split("&")) {
          if (!part.trim().isEmpty()) {
            builder.queryParam("facet.q", part.trim());
          }
        }
      } else {
        builder.queryParam("facet.q", "");
      }
      builder.queryParam("resultType", CATEGORIES_RESULT_TYPE);
      builder.queryParam("sortBy", CATEGORIES_SORT_BY);
      builder.queryParam("sortOrder", "");
      builder.queryParam("type", CATEGORIES_TYPE);

      String url = builder.build().encode().toUriString();
      HttpHeaders headers = new HttpHeaders();
      headers.set(HttpHeaders.ACCEPT, APPLICATION_JSON_VALUE);
      headers.set(HttpHeaders.USER_AGENT, SERVICE_1_0);
      HttpEntity<String> entity = new HttpEntity<>(headers);

      log.debug("Forwarding categories request to SNIG: {}", url);
      var response = restTemplate.exchange(url, HttpMethod.GET, entity, Object.class);

      log.info("SNIG categories response status: {}", response.getStatusCode());
      Object body = response.getBody();
      if (body instanceof Map<?, ?> responseBody) {
        return extractCategoryFacets(responseBody);
      }
      log.warn("SNIG categories response body is not a map, returning empty categories");
      return Collections.emptyMap();
    } catch (Exception e) {
      log.warn("SNIG categories call failed, returning empty categories", e);
      return Collections.emptyMap();
    }
  }

  /**
   * Extract ALL facet dimensions from the SNIG response body.
   * The SNIG response contains a "summary" object with a "dimension" array,
   * where each dimension has a "@name" key identifying the facet type and a
   * "category" array of facet entries with "@value", "@label", and "@count" fields.
   * <p>
   * All dimensions are extracted and returned as a map where each key is the
   * dimension name (e.g. "topicCat", "inspireThemeURI", "s101", "orgName")
   * and each value is a list of facet entries with "value", "label", and "count" fields.
   */
  @SuppressWarnings("unchecked")
  private Map<String, Object> extractCategoryFacets(Map<?, ?> responseBody) {
    Map<String, Object> result = new LinkedHashMap<>();

    Object summary = responseBody.get("summary");
    if (!(summary instanceof Map<?, ?> summaryMap)) {
      log.warn("SNIG response missing 'summary' object, returning empty categories");
      return Collections.emptyMap();
    }

    Object totalCountRaw = summaryMap.get(AT_COUNT);
    if (totalCountRaw != null) {
      try {
        result.put(AT_COUNT, Integer.parseInt(totalCountRaw.toString()));
      } catch (NumberFormatException e) {
        log.warn("Could not parse SNIG summary @count value: {}", totalCountRaw);
      }
    }

    Object dimension = summaryMap.get("dimension");
    if (!(dimension instanceof List<?> dimensionList)) {
      log.warn("SNIG response missing 'summary.dimension' array, returning empty categories");
      return Collections.emptyMap();
    }

    for (Object dimObj : dimensionList) {
      if (!(dimObj instanceof Map<?, ?> dim)) continue;
      Object name = dim.get(AT_NAME);
      if (name == null) continue;

      String dimName = name.toString();
      List<Map<String, Object>> entries = new ArrayList<>();
      extractFacetEntries(dim, entries);
      if (!entries.isEmpty()) {
        result.put(dimName, entries);
      }
    }

    log.debug("Extracted {} facet dimensions from SNIG: {}",
        result.size(), result.keySet());
    return result;
  }

  /**
   * Extract individual facet entries from a dimension object.
   * Each dimension contains a "category" array of entry maps with
   * "@value", "@label", and "@count" fields.
   */
  private void extractFacetEntries(Map<?, ?> dimension, List<Map<String, Object>> entries) {
    Object categoryObj = dimension.get(CATEGORY_KEY);
    if (!(categoryObj instanceof List<?> categoryList)) {
      log.warn("SNIG dimension missing '{}' array, skipping dimension", CATEGORY_KEY);
      return;
    }

    for (Object catObj : categoryList) {
      if (!(catObj instanceof Map<?, ?> catMap)) continue;

      Map<String, Object> facetEntry = new LinkedHashMap<>();
      Object value = catMap.get(AT_VALUE);
      Object label = catMap.get(AT_LABEL);
      Object count = catMap.get(AT_COUNT);

      if (value != null) {
        facetEntry.put("value", value.toString());
      }
      if (label != null) {
        facetEntry.put("label", label.toString());
      }
      if (count != null) {
        try {
          facetEntry.put("count", Integer.parseInt(count.toString()));
        } catch (NumberFormatException e) {
          facetEntry.put("count", 0);
        }
      }
      if (!facetEntry.isEmpty()) {
        entries.add(facetEntry);
      }
    }
  }

}