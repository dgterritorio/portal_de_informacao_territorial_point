package pt.gov.dgt.point.rest.dto;

/**
 * One aggregate cell from the OOTU {@code /aggregate} endpoint.
 *
 * @param code  Geographic entity code (from {@code location.code}).
 * @param name  Geographic entity display name (from {@code location.name}).
 * @param value Aggregated value (from {@code value_sum}).
 * @param year  Time dimension year (from {@code date.year}).
 */
public record OotuCellDto(String code, String name, Double value, String year) {}

