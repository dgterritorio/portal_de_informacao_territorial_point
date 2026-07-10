package pt.gov.dgt.point.rest.controller;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StreamUtils;
import org.springframework.web.bind.annotation.*;
import pt.gov.dgt.point.rest.dto.*;
import pt.gov.dgt.point.rest.service.OotuService;

import java.io.InputStream;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/observatorio")
@RequiredArgsConstructor
public class ObservatorioController {

  private static final String NO_DATA_BODY =
      "{\"type\":\"NO_DATA\",\"description\":\"No data available.\"}";

  private final OotuService ootuService;

  // ── helpers ─────────────────────────────────────────────────────────────

  private ResponseEntity<Object> invalidCube(IllegalArgumentException e) {
    return ResponseEntity.badRequest().body(
        Map.of("type", "INVALID_CUBE", "message", e.getMessage(),
               "supported", OotuService.SUPPORTED_CUBES));
  }

  // ── endpoints ────────────────────────────────────────────────────────────

  /** List all indicators for a cube. */
  @GetMapping("/indicators")
  public ResponseEntity<?> getIndicators(
      @RequestParam(defaultValue = "new_observatorio") String cube,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "500") int pageSize) {
    try {
      return ResponseEntity.ok(ootuService.getIndicators(cube, page, pageSize));
    } catch (IllegalArgumentException e) {
      return invalidCube(e);
    }
  }

  /** List available years (most-recent first) for a given indicator and cube. */
  @GetMapping("/indicators/{id}/years")
  public ResponseEntity<?> getYears(
      @PathVariable int id,
      @RequestParam(defaultValue = "new_observatorio") String cube) {
    try {
      OotuYearsResponse r = ootuService.getYears(cube, id);
      if (r.years().isEmpty()) return noData();
      return ResponseEntity.ok(r);
    } catch (IllegalArgumentException e) {
      return invalidCube(e);
    }
  }

  /** List location groups available for an indicator in a given time expression. */
  @GetMapping("/indicators/{id}/locations")
  public ResponseEntity<?> getLocations(
      @PathVariable int id,
      @RequestParam String year,
      @RequestParam(defaultValue = "new_observatorio") String cube) {
    try {
      OotuLocationsResponse r = ootuService.getLocations(cube, id, year);
      if (r.locations().isEmpty()) return noData();
      return ResponseEntity.ok(r);
    } catch (IllegalArgumentException e) {
      return invalidCube(e);
    }
  }

  /**
   * Aggregate data for an indicator and location group across all available years.
   * The response contains one cell per geographic entity per year.
   */
  @GetMapping("/indicators/{id}/aggregate")
  public ResponseEntity<?> getAggregate(
      @PathVariable int id,
      @RequestParam String location,
      @RequestParam(defaultValue = "new_observatorio") String cube) {
    try {
      OotuAggregateResponse r = ootuService.getAggregate(cube, id, location);
      if (r.cells().isEmpty()) return noData();
      return ResponseEntity.ok(r);
    } catch (IllegalArgumentException e) {
      return invalidCube(e);
    }
  }

  /**
   * Aggregate data for an indicator across all years, aggregated across all locations.
   */
  @GetMapping("/indicators/{id}/history")
  public ResponseEntity<?> getHistory(
      @PathVariable int id,
      @RequestParam(defaultValue = "new_observatorio") String cube) {
    try {
      var cells = ootuService.getIndicatorHistory(cube, id);
      if (cells.isEmpty()) return noData();
      return ResponseEntity.ok(Map.of("cells", cells));
    } catch (IllegalArgumentException e) {
      return invalidCube(e);
    }
  }

  /** Paginated raw fact records for a specific indicator, year, and location group. */
  @GetMapping("/indicators/{id}/facts")
  public ResponseEntity<?> getFacts(
      @PathVariable int id,
      @RequestParam String year,
      @RequestParam String location,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "50") int pageSize,
      @RequestParam(defaultValue = "new_observatorio") String cube) {
    try {
      OotuFactsResponse r = ootuService.getFacts(cube, id, year, location, page, pageSize);
      return ResponseEntity.ok(r);
    } catch (IllegalArgumentException e) {
      return invalidCube(e);
    }
  }

  /**
   * Streams a CSV export of fact records directly from OOTU.
   * {@code header=labels} is always appended; {@code fields} and {@code order} are optional.
   */
  @GetMapping("/indicators/{id}/facts/csv")
  public void getFactsCsv(
      @PathVariable int id,
      @RequestParam String year,
      @RequestParam String location,
      @RequestParam(defaultValue = "new_observatorio") String cube,
      @RequestParam(required = false) String fields,
      @RequestParam(required = false) String order,
      HttpServletResponse response) throws Exception {
    try {
      ootuService.validateCube(cube);
      String filename = "observatorio-" + cube + "-" + id + "-" + year + "-" + location + ".csv";
      response.setContentType(MediaType.TEXT_PLAIN_VALUE + ";charset=UTF-8");
      response.setHeader("Content-Disposition", "attachment; filename=\"" + filename + "\"");
      try (InputStream in = ootuService.streamFactsCsv(cube, id, year, location, fields, order)) {
        StreamUtils.copy(in, response.getOutputStream());
      }
    } catch (IllegalArgumentException e) {
      response.sendError(HttpStatus.BAD_REQUEST.value(), e.getMessage());
    } catch (Exception e) {
      log.warn("OotuController: CSV stream failed for indicator {} year {} location {}: {}",
          id, year, location, e.getMessage());
      response.sendError(HttpStatus.BAD_GATEWAY.value(), "OOTU CSV unavailable");
    }
  }

  /**
   * Indicator metadata from the OOTU search API (name, symbol, precision, default geo/year).
   * Also includes a direct link to the indicator on the OOTU website.
   */
  @GetMapping("/indicators/{id}/info")
  public ResponseEntity<?> getIndicatorInfo(@PathVariable int id) {
    var info = ootuService.getIndicatorInfo(id);
    if (info == null) return noData();
    return ResponseEntity.ok(info);
  }

  /**
   * AI-generated analysis for an indicator.
   * {@code year} and {@code location} are typically sourced from the indicator legend defaults.
   */
  @GetMapping("/indicators/{id}/ai")
  public ResponseEntity<?> getIndicatorAi(
      @PathVariable int id,
      @RequestParam String year,
      @RequestParam String location) {
    var ai = ootuService.getIndicatorAi(id, year, location);
    if (ai == null) return noData();
    return ResponseEntity.ok(ai);
  }

  /**
   * Describes the analytical cell (cuts and context) for debugging purposes.
   */
  @GetMapping("/cell")
  public ResponseEntity<?> getCell(
      @RequestParam(defaultValue = "new_observatorio") String cube,
      @RequestParam(required = false) Integer indicator,
      @RequestParam(required = false) String year,
      @RequestParam(required = false) String location) {
    try {
      var cell = ootuService.getCell(cube, indicator, year, location);
      if (cell == null) return noData();
      return ResponseEntity.ok(cell);
    } catch (IllegalArgumentException e) {
      return invalidCube(e);
    }
  }

  private ResponseEntity<Object> noData() {
    return ResponseEntity.status(HttpStatus.NOT_FOUND)
        .contentType(MediaType.APPLICATION_JSON)
        .body(NO_DATA_BODY);
  }
}

