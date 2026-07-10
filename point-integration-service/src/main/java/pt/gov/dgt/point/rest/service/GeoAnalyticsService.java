package pt.gov.dgt.point.rest.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import pt.gov.dgt.point.rest.dto.GeoDistributionDto;
import pt.gov.dgt.point.rest.repository.SearchLogRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for geographic analytics.
 * Provides statistics on visitor distribution by country, region, and city.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GeoAnalyticsService {

    private final SearchLogRepository searchLogRepository;

    /**
     * Get geographic distribution of searches within a date range.
     *
     * @param startDate start of the date range
     * @param endDate   end of the date range
     * @param topN      number of top results to return for each category
     * @return geographic distribution statistics
     */
    public GeoDistributionDto getGeoDistribution(LocalDateTime startDate, LocalDateTime endDate, int topN) {
        log.info("Getting geo distribution from {} to {}, top {}", startDate, endDate, topN);

        // Get country distribution
        List<Object[]> countryData = searchLogRepository.findTopCountries(startDate, endDate, topN);
        long totalGeolocated = countryData.stream()
                .mapToLong(row -> ((Number) row[1]).longValue())
                .sum();

        List<GeoDistributionDto.CountryStats> countries = countryData.stream()
                .map(row -> {
                    String country = (String) row[0];
                    Long count = ((Number) row[1]).longValue();
                    Double percentage = totalGeolocated > 0 ? (count * 100.0 / totalGeolocated) : 0.0;
                    return GeoDistributionDto.CountryStats.builder()
                            .country(country)
                            .count(count)
                            .percentage(Math.round(percentage * 100.0) / 100.0)
                            .build();
                })
                .collect(Collectors.toList());

        // Get region distribution (top N)
        List<Object[]> regionData = searchLogRepository.countByRegion(startDate, endDate);
        List<GeoDistributionDto.RegionStats> regions = regionData.stream()
                .limit(topN)
                .map(row -> {
                    String region = (String) row[0];
                    String country = (String) row[1];
                    Long count = ((Number) row[2]).longValue();
                    Double percentage = totalGeolocated > 0 ? (count * 100.0 / totalGeolocated) : 0.0;
                    return GeoDistributionDto.RegionStats.builder()
                            .region(region)
                            .country(country)
                            .count(count)
                            .percentage(Math.round(percentage * 100.0) / 100.0)
                            .build();
                })
                .collect(Collectors.toList());

        // Get city distribution (top N)
        List<Object[]> cityData = searchLogRepository.countByCity(startDate, endDate);
        List<GeoDistributionDto.CityStats> cities = cityData.stream()
                .limit(topN)
                .map(row -> {
                    String city = (String) row[0];
                    String region = (String) row[1];
                    String country = (String) row[2];
                    Long count = ((Number) row[3]).longValue();
                    Double percentage = totalGeolocated > 0 ? (count * 100.0 / totalGeolocated) : 0.0;
                    return GeoDistributionDto.CityStats.builder()
                            .city(city)
                            .region(region)
                            .country(country)
                            .count(count)
                            .percentage(Math.round(percentage * 100.0) / 100.0)
                            .build();
                })
                .collect(Collectors.toList());

        return GeoDistributionDto.builder()
                .totalGeolocatedSearches(totalGeolocated)
                .countries(countries)
                .regions(regions)
                .cities(cities)
                .build();
    }

    /**
     * Get geographic distribution for the last N days.
     *
     * @param days number of days to look back
     * @param topN number of top results to return for each category
     * @return geographic distribution statistics
     */
    public GeoDistributionDto getGeoDistributionForLastDays(int days, int topN) {
        LocalDateTime endDate = LocalDateTime.now();
        LocalDateTime startDate = endDate.minusDays(days);
        return getGeoDistribution(startDate, endDate, topN);
    }
}

