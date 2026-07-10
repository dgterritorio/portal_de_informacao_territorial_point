package pt.gov.dgt.point.rest.dto;

import java.util.List;

/**
 * Response envelope for {@code GET /api/observatorio/indicators/{id}/aggregate}.
 * Contains all available years for the requested location group and indicator.
 *
 * @param group Location group used in the query (e.g. {@code gg_concelhos}).
 * @param cells Aggregate cells, one per geographic entity per year.
 */
public record OotuAggregateResponse(String group, List<OotuCellDto> cells) {}

