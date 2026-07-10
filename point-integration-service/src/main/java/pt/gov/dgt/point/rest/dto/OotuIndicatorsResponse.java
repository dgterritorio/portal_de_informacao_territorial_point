package pt.gov.dgt.point.rest.dto;

import java.util.List;

/**
 * Response envelope for {@code GET /api/observatorio/indicators}.
 *
 * @param total      Total number of indicators in the cube.
 * @param page       Zero-based current page index.
 * @param pageSize   Number of records per page.
 * @param indicators Indicators on the current page.
 */
public record OotuIndicatorsResponse(
    int total,
    int page,
    int pageSize,
    List<OotuIndicatorDto> indicators
) {}
