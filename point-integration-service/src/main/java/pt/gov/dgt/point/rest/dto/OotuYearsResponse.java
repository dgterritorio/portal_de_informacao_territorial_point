package pt.gov.dgt.point.rest.dto;

import java.util.List;

/** Response envelope for {@code GET /api/observatorio/indicators/{id}/years}. */
public record OotuYearsResponse(List<String> years) {}

