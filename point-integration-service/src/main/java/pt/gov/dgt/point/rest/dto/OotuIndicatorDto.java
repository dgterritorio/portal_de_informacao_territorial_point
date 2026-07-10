package pt.gov.dgt.point.rest.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * A single indicator returned by the OOTU {@code /members/indicator} endpoint.
 *
 * <p>{@code @JsonIgnoreProperties(ignoreUnknown = true)} ensures graceful deserialization of stale
 * Redis cache entries that may contain field names from previous DTO versions (e.g. {@code public_id}
 * instead of {@code publicId}).
 *
 * @param id       Internal OLAP indicator ID (from {@code indicator.id}), used for API calls and OOTU redirects.
 * @param publicId Public-facing indicator ID (from {@code indicator.public_id}), displayed in listings and details.
 * @param name     Display name in Portuguese (from {@code indicator.name_pt}).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record OotuIndicatorDto(
    int id,
    int publicId,
    String name
) {}

