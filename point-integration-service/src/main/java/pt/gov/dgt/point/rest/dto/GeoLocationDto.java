package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for geolocation data extracted from IP addresses using MaxMind GeoLite2.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GeoLocationDto {

    /**
     * Country name (e.g., "Portugal", "Spain")
     */
    private String country;

    /**
     * Country ISO code (e.g., "PT", "ES")
     */
    private String countryCode;

    /**
     * Region/state name (e.g., "Lisboa", "Catalonia")
     */
    private String region;

    /**
     * City name (e.g., "Lisboa", "Porto")
     */
    private String city;

    /**
     * Latitude coordinate
     */
    private Double latitude;

    /**
     * Longitude coordinate
     */
    private Double longitude;

    /**
     * Postal code (if available)
     */
    private String postalCode;

    /**
     * Time zone (e.g., "Europe/Lisbon")
     */
    private String timeZone;
}

