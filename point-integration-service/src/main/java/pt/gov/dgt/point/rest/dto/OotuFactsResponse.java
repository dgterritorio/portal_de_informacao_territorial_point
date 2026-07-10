package pt.gov.dgt.point.rest.dto;

import java.util.List;

/**
 * Response envelope for {@code GET /api/observatorio/indicators/{id}/facts}.
 *
 * @param total    Total number of matching fact records across all pages.
 * @param page     Zero-based current page index.
 * @param pageSize Number of records per page.
 * @param records  Records on the current page.
 */
public record OotuFactsResponse(int total, int page, int pageSize, List<OotuFactDto> records) {}

