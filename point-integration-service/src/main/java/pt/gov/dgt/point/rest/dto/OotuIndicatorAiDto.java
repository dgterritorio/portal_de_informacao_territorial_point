package pt.gov.dgt.point.rest.dto;

/**
 * AI-generated analysis for an indicator returned by the OOTU {@code /api/v1/indicators/ai} endpoint.
 *
 * @param indicatorId the indicator this analysis belongs to
 * @param year        reference year the analysis describes
 * @param analysis    markdown-formatted analysis text
 */
public record OotuIndicatorAiDto(
    int indicatorId,
    int year,
    String analysis
) {}

