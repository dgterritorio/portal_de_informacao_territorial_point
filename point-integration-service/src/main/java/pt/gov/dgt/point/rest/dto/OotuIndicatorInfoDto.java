package pt.gov.dgt.point.rest.dto;

/**
 * Indicator metadata returned by the OOTU {@code /api/v1/search/indicators/ids} endpoint.
 *
 * @param id         indicator numeric identifier
 * @param name       human-readable name (Portuguese)
 * @param symbol     unit symbol, e.g. {@code [€]}
 * @param type       indicator type, e.g. {@code standard}
 * @param precision  number of decimal places for display
 * @param defaultGeo default geographic table name from the indicator legend (e.g. {@code gg_concelhos})
 * @param defaultYear default reference year from the indicator legend (e.g. {@code 2021})
 * @param exploreUrl  direct link to the indicator on the OOTU website
 * @param description AI-generated analysis text (markdown), {@code null} when unavailable
 */
public record OotuIndicatorInfoDto(
    int id,
    String name,
    String symbol,
    String type,
    int precision,
    String defaultGeo,
    String defaultYear,
    String exploreUrl,
    String description
) {}

