package pt.gov.dgt.point.rest.dto;

/**
 * A geographic grouping returned by the OOTU {@code /members/location} endpoint.
 *
 * @param group Location category code used in API cuts (e.g. {@code gg_concelhos}).
 * @param label Human-readable category label (e.g. {@code Concelhos}).
 */
public record OotuLocationDto(String group, String label) {}

