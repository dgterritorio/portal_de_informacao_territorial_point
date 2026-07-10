package pt.gov.dgt.point.rest.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;
import pt.gov.dgt.point.rest.dto.*;

import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

/**
 * Service that delegates to the OOTU OLAP REST API.
 * <p>
 * Supported cubes: {@code new_observatorio}, {@code cos}, {@code crus}, {@code cos_derived}, {@code crus_derived}, {@code srup}.
 * <p>
 * All {@code timeExpr} parameters are passed verbatim to the OLAP {@code cut=date@default:{timeExpr}} parameter and accept either a calendar year
 * (e.g. {@code 2023}) or a relative expression (e.g. {@code lastyear}).
 * <p>
 * {@link #getFacts} and {@link #streamFactsCsv} are intentionally not cached as they are user-driven, paginated, and/or streamed.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OotuService {

  public static final Set<String> SUPPORTED_CUBES = Set.of(
      "new_observatorio", "cos", "crus", "cos_derived", "crus_derived", "srup"
  );

  /** Supported aggregation functions for the OLAP API. */
  public static final Set<String> SUPPORTED_AGGREGATES = Set.of("value_sum", "value_avg");

  private static final String DATA = "data";
  private static final String RESULTS = "results";
  private static final String INDICATOR_ID = "indicator.id";
  private static final String INDICATOR_PUBLIC_ID = "indicator.public_id";
  private static final String INDICATOR_NAME_PT = "indicator.name_pt";
  private static final String DATE_YEAR = "date.year";
  private static final String LOCATION_GEOTABLE = "location.geotable";
  private static final String LOCATION_CATEGORY_NAME = "location.category_name";
  private static final String LOCATION_CODE = "location.code";
  private static final String LOCATION_NAME = "location.name";
  private static final String VALUE_SUM = "value_sum";

  /** Reserved characters that must be escaped in OLAP cut/drilldown expressions. */
  private static final Set<Character> SPECIAL_CHARS = Set.of('|', '@', ':', ';', '-');

  @Value("${ootu.base-url:https://ootu.dgterritorio.gov.pt}")
  private String baseUrl;

  @Value("${ootu.api-key:}")
  private String apiKey;

  private final ObjectMapper objectMapper;
  private final HttpClient httpClient;

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * Validates cube name; throws {@link IllegalArgumentException} for unknown values.
   */
  public void validateCube(String cube) {
    if (!SUPPORTED_CUBES.contains(cube)) {
      throw new IllegalArgumentException("Unknown cube: " + cube + ". Supported: " + SUPPORTED_CUBES);
    }
  }

  @Cacheable(value = "ootu-indicators", key = "#cube + ':' + #page + ':' + #pageSize", unless = "#result == null")
  public OotuIndicatorsResponse getIndicators(String cube, int page, int pageSize) {
    log.info("Getting indicators for cube: {}, page: {}, size: {}", cube, page, pageSize);
    validateCube(cube);
    String url = url(cube, "members/indicator").queryParam("depth", 1).toUriString();
    log.debug("OOTU indicators URL: {}", url);
    JsonNode root = get(url);
    if (root == null) {
      return new OotuIndicatorsResponse(0, page, pageSize, List.of());
    }
    List<OotuIndicatorDto> all = new ArrayList<>();
    // The OOTU /members/* endpoint returns the array under the "data" key, not "members".
    for (JsonNode m : root.path(DATA)) {
      int id = m.path(INDICATOR_ID).asInt(0);
      int publicId = m.path(INDICATOR_PUBLIC_ID).asInt(0);
      String name = m.path(INDICATOR_NAME_PT).asText("");
      if (id > 0) {
        all.add(new OotuIndicatorDto(id, publicId, name));
      }
    }

    int total = all.size();
    int start = Math.min(total, page * pageSize);
    int end = Math.min(total, start + pageSize);
    List<OotuIndicatorDto> paged = (start < end) ? new ArrayList<>(all.subList(start, end)) : List.of();

    log.debug("Returning {}/{} indicators for cube {}", paged.size(), total, cube);
    return new OotuIndicatorsResponse(total, page, pageSize, paged);
  }

  @Cacheable(value = "ootu-years", key = "#cube + ':' + #indicatorId", unless = "#result == null")
  public OotuYearsResponse getYears(String cube, int indicatorId) {
    return getYears(cube, indicatorId, null);
  }

  /**
   * Fetches available years for an indicator, optionally filtered by level.
   *
   * @param cube the cube name
   * @param indicatorId the indicator ID
   * @param level the level to filter by (e.g. "year", "letivo"), or null for all
   * @return response with sorted list of years (most recent first)
   */
  @Cacheable(value = "ootu-years", key = "#cube + ':' + #indicatorId + ':' + (#level ?: 'default')", unless = "#result == null")
  public OotuYearsResponse getYears(String cube, int indicatorId, String level) {
    validateCube(cube);
    UriComponentsBuilder builder = url(cube, "members/date")
        .queryParam("depth", 1)
        .queryParam("hierarchy", "default")
        .queryParam("cut", "indicator:" + indicatorId);

    if (level != null && !level.isBlank()) {
      builder.queryParam("level", level);
    }

    String url = builder.toUriString();
    JsonNode root = get(url);
    if (root == null) {
      return new OotuYearsResponse(List.of());
    }
    List<String> years = new ArrayList<>();
    for (JsonNode m : root.path(DATA)) {
      String y = m.path(DATE_YEAR).asText(null);
      if (y != null && !y.isBlank()) {
        years.add(y);
      }
    }
    years.sort(Comparator.reverseOrder());
    return new OotuYearsResponse(years);
  }

  @Cacheable(value = "ootu-locations", key = "#cube + ':' + #indicatorId + ':' + #timeExpr", unless = "#result == null")
  public OotuLocationsResponse getLocations(String cube, int indicatorId, String timeExpr) {
    validateCube(cube);
    String cut = "indicator:" + indicatorId + "|date@default:" + timeExpr;
    String url = url(cube, "members/location")
        .queryParam("depth", 1)
        .queryParam("hierarchy", "default")
        .queryParam("cut", cut)
        .toUriString();
    JsonNode root = get(url);
    if (root == null) {
      return new OotuLocationsResponse(List.of());
    }
    List<OotuLocationDto> locations = new ArrayList<>();
    Set<String> seen = new LinkedHashSet<>();
    for (JsonNode m : root.path(DATA)) {
      // location.geotable holds the table name used as the cut value (e.g. "gg_concelhos").
      // location.category is a numeric code (e.g. 5) and must NOT be used in the cut.
      String group = m.path(LOCATION_GEOTABLE).asText(null);
      String label = m.path(LOCATION_CATEGORY_NAME).asText(null);
      if (group != null && seen.add(group)) {
        locations.add(new OotuLocationDto(group, label != null ? label : group));
      }
    }
    return new OotuLocationsResponse(locations);
  }

  /**
   * Overload that returns all available aggregates (value_sum and value_avg).
   */
  @Cacheable(value = "ootu-aggregate", key = "#cube + ':' + #indicatorId + ':' + #locationGroup", unless = "#result == null")
  public OotuAggregateResponse getAggregate(String cube, int indicatorId, String locationGroup) {
    return getAggregate(cube, indicatorId, locationGroup, null);
  }

  /**
   * Fetches aggregate data for an indicator and location group.
   *
   * @param cube the cube name
   * @param indicatorId the indicator ID
   * @param locationGroup the location group (geotable name)
   * @param aggregates comma-separated list of aggregations (e.g. "value_sum,value_avg") or null for default
   * @return aggregate response with cells containing requested aggregates
   */
  @Cacheable(value = "ootu-aggregate", key = "#cube + ':' + #indicatorId + ':' + #locationGroup + ':' + (#aggregates ?: 'default')", unless = "#result == null")
  public OotuAggregateResponse getAggregate(String cube, int indicatorId, String locationGroup, String aggregates) {
    validateCube(cube);
    String cut = "indicator:" + indicatorId + "|location:" + locationGroup;
    UriComponentsBuilder builder = url(cube, "aggregate")
        .queryParam("drilldown", "flag|date@default|indicator|location")
        .queryParam("cut", cut);

    // Add aggregates parameter if specified
    if (aggregates != null && !aggregates.isBlank()) {
      builder.queryParam("aggregates", aggregates);
    }

    String url = builder.toUriString();
    JsonNode root = get(url);
    if (root == null) {
      return new OotuAggregateResponse(locationGroup, List.of());
    }
    List<OotuCellDto> cells = new ArrayList<>();
    for (JsonNode cell : root.path("cells")) {
      cells.add(new OotuCellDto(
          cell.path(LOCATION_CODE).asText(null),
          cell.path(LOCATION_NAME).asText(null),
          cell.has(VALUE_SUM) ? cell.path(VALUE_SUM).asDouble() : null,
          cell.path(DATE_YEAR).asText(null)
      ));
    }
    return new OotuAggregateResponse(locationGroup, cells);
  }

  /**
   * Describes the analytical cell (cuts and context) for debugging.
   *
   * @param cube the cube name
   * @param indicatorId optional indicator ID for cut
   * @param timeExpr optional time expression for cut
   * @param locationGroup optional location group for cut
   * @return the cell description JSON, or null on error
   */
  @Cacheable(value = "ootu-cell", key = "#cube + ':' + #indicatorId + ':' + #timeExpr + ':' + #locationGroup", unless = "#result == null")
  public JsonNode getCell(String cube, Integer indicatorId, String timeExpr, String locationGroup) {
    validateCube(cube);
    UriComponentsBuilder builder = url(cube, "cell");

    // Build cut from provided parameters
    List<String> cuts = new ArrayList<>();
    if (indicatorId != null) {
      cuts.add("indicator:" + indicatorId);
    }
    if (timeExpr != null && !timeExpr.isBlank()) {
      cuts.add("date@default:" + timeExpr);
    }
    if (locationGroup != null && !locationGroup.isBlank()) {
      cuts.add("location:" + locationGroup);
    }

    if (!cuts.isEmpty()) {
      builder.queryParam("cut", String.join("|", cuts));
    }

    return get(builder.toUriString());
  }

  /**
   * Fetches global history for an indicator (aggregated across all locations).
   */
  @Cacheable(value = "ootu-history", key = "#cube + ':' + #indicatorId", unless = "#result == null || #result.isEmpty()")
  public List<OotuCellDto> getIndicatorHistory(String cube, int indicatorId) {
    validateCube(cube);
    String cut = "indicator:" + indicatorId;
    String url = url(cube, "aggregate")
        .queryParam("drilldown", "date@default")
        .queryParam("cut", cut)
        .toUriString();
    JsonNode root = get(url);
    if (root == null) {
      return List.of();
    }
    List<OotuCellDto> cells = new ArrayList<>();
    for (JsonNode cell : root.path("cells")) {
      cells.add(new OotuCellDto(
          null,
          null,
          cell.has(VALUE_SUM) ? cell.path(VALUE_SUM).asDouble() : null,
          cell.path(DATE_YEAR).asText(null)
      ));
    }
    return cells;
  }

  /**
   * Fetches indicator metadata from the OOTU search API (not cube-based). Returns {@code null} when the indicator is not found.
   */
  @Cacheable(value = "ootu-info", key = "#indicatorId", unless = "#result == null")
  public OotuIndicatorInfoDto getIndicatorInfo(int indicatorId) {
    UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(baseUrl)
        .path("/ootu/api/v1/search/indicators/ids")
        .queryParam("id", indicatorId);
    if (!apiKey.isBlank()) {
      builder.queryParam("api_key", apiKey);
    }
    JsonNode root = get(builder.toUriString());
    if (root == null) {
      return null;
    }
    JsonNode results = root.path(RESULTS);
    if (!results.isArray() || results.isEmpty()) {
      return null;
    }
    JsonNode r = results.get(0);
    String defaultGeo = r.path("legend").path("geo").asText(null);
    String defaultYear = r.path("legend").path("year").path(DATE_YEAR).asText(null);

    // Use fallback values when legend metadata is missing
    String fallbackYear = defaultYear != null ? defaultYear : "2023";
    String fallbackGeo = defaultGeo != null ? defaultGeo : "continental";

    String description = fetchAiAnalysis(indicatorId, fallbackYear, fallbackGeo);

    // Fallback description from indicator metadata if AI analysis is unavailable
    String fallbackDescription = r.path("description").asText(null);
    if (description == null && fallbackDescription != null) {
      description = fallbackDescription;
    }

    return new OotuIndicatorInfoDto(
        r.path("id").asInt(),
        r.path("name").asText(""),
        r.path("symbol").asText(""),
        r.path("type").asText(""),
        r.path("precision").asInt(0),
        defaultGeo,
        defaultYear,
        baseUrl + "/explorar-indicadores/" + indicatorId,
        description
    );
  }

  private String fetchAiAnalysis(int indicatorId, String year, String location) {
    // Try with provided year/location, but don't fail immediately - try fallbacks
    String result = tryFetchAiAnalysis(indicatorId, year, location);
    
    // If that failed, try with fallback values
    if (result == null) {
      result = tryFetchAiAnalysis(indicatorId, "2023", "continental");
    }
    
    return result;
  }

  private String tryFetchAiAnalysis(int indicatorId, String year, String location) {
    if (year == null || location == null) return null;
    UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(baseUrl)
        .path("/ootu/api/v1/indicators/ai")
        .queryParam("id", indicatorId)
        .queryParam("year", year)
        .queryParam("location", location);
    if (!apiKey.isBlank()) {
      builder.queryParam("api_key", apiKey);
    }
    JsonNode aiRoot = get(builder.toUriString());
    if (aiRoot != null) {
      JsonNode aiResults = aiRoot.path(RESULTS);
      if (aiResults.isArray() && !aiResults.isEmpty()) {
        return aiResults.get(0).path("analysis").asText(null);
      }
    }
    return null;
  }

  /**
   * Fetches AI-generated analysis for an indicator from the OOTU API. Returns {@code null} when no analysis is available.
   */
  @Cacheable(value = "ootu-ai", key = "#indicatorId + ':' + #year + ':' + #location", unless = "#result == null")
  public OotuIndicatorAiDto getIndicatorAi(int indicatorId, String year, String location) {
    UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(baseUrl)
        .path("/ootu/api/v1/indicators/ai")
        .queryParam("id", indicatorId)
        .queryParam("year", year)
        .queryParam("location", location);
    if (!apiKey.isBlank()) {
      builder.queryParam("api_key", apiKey);
    }
    JsonNode root = get(builder.toUriString());
    if (root == null) {
      return null;
    }
    JsonNode results = root.path(RESULTS);
    if (!results.isArray() || results.isEmpty()) {
      return null;
    }
    JsonNode r = results.get(0);
    return new OotuIndicatorAiDto(
        r.path("indicator_id").asInt(),
        r.path("year").asInt(),
        r.path("analysis").asText("")
    );
  }

  /**
   * Not cached — paginated user-driven request.
   */
  public OotuFactsResponse getFacts(String cube, int indicatorId,
      String timeExpr, String locationGroup, int page, int pageSize) {
    validateCube(cube);
    int safePage = Math.max(0, page);
    int safeSize = Math.min(100, Math.max(1, pageSize));
    String cut = "indicator:" + indicatorId + "|location:" + locationGroup + "|date@default:" + timeExpr;
    String url = url(cube, "facts")
        .queryParam("cut", cut)
        .queryParam("page", safePage)
        .queryParam("pagesize", safeSize)
        .toUriString();
    JsonNode root = get(url);
    if (root == null) {
      return new OotuFactsResponse(0, safePage, safeSize, List.of());
    }
    
    // OOTU typically returns the total count in "total_count" or "totalCount" or "count"
    int total = root.path("total_count").asInt(root.path("totalCount").asInt(root.path("count").asInt(0)));
    List<OotuFactDto> records = new ArrayList<>();
    for (JsonNode f : root.path("facts")) {
      records.add(new OotuFactDto(
          f.path(LOCATION_CODE).asText(null),
          f.path(LOCATION_NAME).asText(null),
          f.path(DATE_YEAR).asText(null),
          f.has("value") ? f.path("value").asDouble() : null
      ));
    }
    return new OotuFactsResponse(total, safePage, safeSize, records);
  }

  /**
   * Not cached — streams raw CSV bytes from OOTU. Caller must close the stream.
   */
  public InputStream streamFactsCsv(String cube, int indicatorId,
      String timeExpr, String locationGroup,
      String fields, String order) {
    validateCube(cube);
    String cut = "indicator:" + indicatorId + "|location:" + locationGroup + "|date@default:" + timeExpr;
    UriComponentsBuilder builder = url(cube, "facts")
        .queryParam("cut", cut)
        .queryParam("format", "csv")
        .queryParam("header", "labels");
    if (fields != null && !fields.isBlank()) {
      builder.queryParam("fields", fields);
    }
    if (order != null && !order.isBlank()) {
      builder.queryParam("order", order);
    }

    try {
      HttpRequest request = HttpRequest.newBuilder()
          .uri(builder.build().toUri())
          .GET().timeout(Duration.ofSeconds(30))
          .build();
      HttpResponse<InputStream> response =
          httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
      if (response.statusCode() != 200) {
        log.warn("OOTU CSV returned HTTP {} for {}", response.statusCode(), builder.toUriString());
        if (response.body() != null) response.body().close();
        return InputStream.nullInputStream();
      }
      return response.body();
    } catch (Exception e) {
      log.error("Failed to stream OOTU CSV: {}", e.getMessage());
      return InputStream.nullInputStream();
    }
  }

  // -------------------------------------------------------------------------
  // Internals
  // -------------------------------------------------------------------------

  private UriComponentsBuilder url(String cube, String endpoint) {
    UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(baseUrl)
        .pathSegment("olap")
        .pathSegment("cube", cube, endpoint);
    if (!apiKey.isBlank()) {
      builder.queryParam("api_key", apiKey);
    }
    return builder;
  }

  private JsonNode get(String url) {
    try {
      HttpRequest request = HttpRequest.newBuilder()
          .uri(URI.create(encodeSpecialChars(url)))
          .GET().timeout(Duration.ofSeconds(15))
          .build();
      HttpResponse<String> response =
          httpClient.send(request, HttpResponse.BodyHandlers.ofString());
      if (response.statusCode() != 200) {
        log.warn("OotuService: HTTP {} for {}", response.statusCode(), url);
        return null;
      }
      log.debug("OotuService: got {} bytes from {}", response.body().length(), url);
      return objectMapper.readTree(response.body());
    } catch (Exception e) {
      log.warn("OotuService: request failed for {}: {}", url, e.getMessage());
      return null;
    }
  }

  /**
   * Encodes special characters in OLAP expressions for URI inclusion.
   * This handles the encoding needed for pipe ({@code |}) and at ({@code @}) characters.
   *
   * @param url the URL string to encode
   * @return the URL with special characters encoded
   */
  private static String encodeSpecialChars(String url) {
    return url.replace("|", "%7C").replace("@", "%40");
  }

  /**
   * Escapes special characters in OLAP expressions according to the API spec.
   * Reserved characters ({@code |}, {@code @}, {@code :}, {@code ;}, {@code -}) are escaped with backslash.
   *
   * @param value the value to escape
   * @return the escaped value
   */
  public static String escapeOlapValue(String value) {
    if (value == null || value.isBlank()) {
      return value;
    }
    StringBuilder sb = new StringBuilder();
    for (char c : value.toCharArray()) {
      if (SPECIAL_CHARS.contains(c)) {
        sb.append('\\');
      }
      sb.append(c);
    }
    return sb.toString();
  }

  /**
   * Validates that an aggregation function name is supported.
   *
   * @param aggregate the aggregation name (e.g. "value_sum", "value_avg")
   * @return true if supported, false otherwise
   */
  public static boolean isValidAggregate(String aggregate) {
    return aggregate == null || aggregate.isBlank() || SUPPORTED_AGGREGATES.contains(aggregate);
  }
}
