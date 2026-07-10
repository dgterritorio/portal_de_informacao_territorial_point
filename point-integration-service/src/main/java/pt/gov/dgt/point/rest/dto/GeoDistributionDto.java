package pt.gov.dgt.point.rest.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO for geographic distribution analytics.
 * Contains visitor statistics grouped by country, region, and city.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GeoDistributionDto {

    /**
     * Total number of searches with geolocation data
     */
    private Long totalGeolocatedSearches;

    /**
     * Distribution by country
     */
    private List<CountryStats> countries;

    /**
     * Distribution by region
     */
    private List<RegionStats> regions;

    /**
     * Distribution by city
     */
    private List<CityStats> cities;

    /**
     * Statistics for a country
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CountryStats {
        private String country;
        private Long count;
        private Double percentage;
    }

    /**
     * Statistics for a region
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RegionStats {
        private String region;
        private String country;
        private Long count;
        private Double percentage;
    }

    /**
     * Statistics for a city
     */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CityStats {
        private String city;
        private String region;
        private String country;
        private Long count;
        private Double percentage;
    }
}

