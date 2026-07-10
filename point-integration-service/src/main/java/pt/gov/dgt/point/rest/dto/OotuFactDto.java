package pt.gov.dgt.point.rest.dto;

/**
 * One individual fact record from the OOTU {@code /facts} endpoint.
 *
 * @param locationCode Geographic entity code (from {@code location.code}).
 * @param locationName Geographic entity display name (from {@code location.name}).
 * @param year         Year string (from {@code date.year}).
 * @param value        Raw indicator value (from {@code value}).
 */
public record OotuFactDto(String locationCode, String locationName, String year, Double value) {}

