package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pt.gov.dgt.point.rest.dto.GeoDistributionDto;
import pt.gov.dgt.point.rest.repository.SearchLogRepository;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("GeoAnalyticsService")
class GeoAnalyticsServiceTest {

    @Mock
    private SearchLogRepository searchLogRepository;

    private GeoAnalyticsService service;

    @BeforeEach
    void setUp() {
        service = new GeoAnalyticsService(searchLogRepository);
    }

    @Nested
    @DisplayName("getGeoDistribution")
    class GetGeoDistribution {

        @Test
        @DisplayName("should calculate country distribution with percentages")
        void shouldCalculateCountryDistributionWithPercentages() {
            LocalDateTime startDate = LocalDateTime.of(2024, 1, 1, 0, 0);
            LocalDateTime endDate = LocalDateTime.of(2024, 12, 31, 23, 59);

            List<Object[]> countryData = Arrays.asList(
                    new Object[]{"Portugal", 800L},
                    new Object[]{"Spain", 150L},
                    new Object[]{"France", 50L}
            );

            when(searchLogRepository.findTopCountries(eq(startDate), eq(endDate), eq(5)))
                    .thenReturn(countryData);
            when(searchLogRepository.countByRegion(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());
            when(searchLogRepository.countByCity(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());

            GeoDistributionDto result = service.getGeoDistribution(startDate, endDate, 5);

            assertThat(result.getTotalGeolocatedSearches()).isEqualTo(1000L);
            assertThat(result.getCountries()).hasSize(3);
            assertThat(result.getCountries().get(0).getCountry()).isEqualTo("Portugal");
            assertThat(result.getCountries().get(0).getCount()).isEqualTo(800L);
            assertThat(result.getCountries().get(0).getPercentage()).isEqualTo(80.0);
            assertThat(result.getCountries().get(1).getPercentage()).isEqualTo(15.0);
            assertThat(result.getCountries().get(2).getPercentage()).isEqualTo(5.0);
        }

        @Test
        @DisplayName("should return zero percentage when total geolocated is zero")
        void shouldReturnZeroPercentageWhenTotalIsZero() {
            LocalDateTime startDate = LocalDateTime.of(2024, 1, 1, 0, 0);
            LocalDateTime endDate = LocalDateTime.of(2024, 12, 31, 23, 59);

            when(searchLogRepository.findTopCountries(eq(startDate), eq(endDate), anyInt()))
                    .thenReturn(Collections.emptyList());
            when(searchLogRepository.countByRegion(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());
            when(searchLogRepository.countByCity(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());

            GeoDistributionDto result = service.getGeoDistribution(startDate, endDate, 5);

            assertThat(result.getTotalGeolocatedSearches()).isZero();
            assertThat(result.getCountries()).isEmpty();
            assertThat(result.getRegions()).isEmpty();
            assertThat(result.getCities()).isEmpty();
        }

        @Test
        @DisplayName("should limit regions to topN results")
        void shouldLimitRegionsToTopNResults() {
            LocalDateTime startDate = LocalDateTime.of(2024, 1, 1, 0, 0);
            LocalDateTime endDate = LocalDateTime.of(2024, 12, 31, 23, 59);

            List<Object[]> countryData = Collections.singletonList(
                    new Object[]{"Portugal", 100L}
            );

            List<Object[]> regionData = Arrays.asList(
                    new Object[]{"Lisboa", "Portugal", 50L},
                    new Object[]{"Porto", "Portugal", 30L},
                    new Object[]{"Faro", "Portugal", 20L}
            );

            when(searchLogRepository.findTopCountries(eq(startDate), eq(endDate), eq(2)))
                    .thenReturn(countryData);
            when(searchLogRepository.countByRegion(eq(startDate), eq(endDate)))
                    .thenReturn(regionData);
            when(searchLogRepository.countByCity(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());

            GeoDistributionDto result = service.getGeoDistribution(startDate, endDate, 2);

            // Regions should be limited to topN=2
            assertThat(result.getRegions()).hasSize(2);
            assertThat(result.getRegions().get(0).getRegion()).isEqualTo("Lisboa");
            assertThat(result.getRegions().get(1).getRegion()).isEqualTo("Porto");
        }

        @Test
        @DisplayName("should include city distribution with region and country")
        void shouldIncludeCityDistributionWithRegionAndCountry() {
            LocalDateTime startDate = LocalDateTime.of(2024, 1, 1, 0, 0);
            LocalDateTime endDate = LocalDateTime.of(2024, 12, 31, 23, 59);

            List<Object[]> countryData = Collections.singletonList(
                    new Object[]{"Portugal", 100L}
            );

            List<Object[]> cityData = Arrays.asList(
                    new Object[]{"Lisbon", "Lisboa", "Portugal", 60L},
                    new Object[]{"Porto", "Porto", "Portugal", 40L}
            );

            when(searchLogRepository.findTopCountries(eq(startDate), eq(endDate), anyInt()))
                    .thenReturn(countryData);
            when(searchLogRepository.countByRegion(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());
            when(searchLogRepository.countByCity(eq(startDate), eq(endDate)))
                    .thenReturn(cityData);

            GeoDistributionDto result = service.getGeoDistribution(startDate, endDate, 10);

            assertThat(result.getCities()).hasSize(2);
            assertThat(result.getCities().get(0).getCity()).isEqualTo("Lisbon");
            assertThat(result.getCities().get(0).getRegion()).isEqualTo("Lisboa");
            assertThat(result.getCities().get(0).getCountry()).isEqualTo("Portugal");
            assertThat(result.getCities().get(0).getCount()).isEqualTo(60L);
            assertThat(result.getCities().get(0).getPercentage()).isEqualTo(60.0);
        }

        @Test
        @DisplayName("should round percentages to 2 decimal places")
        void shouldRoundPercentagesToTwoDecimalPlaces() {
            LocalDateTime startDate = LocalDateTime.of(2024, 1, 1, 0, 0);
            LocalDateTime endDate = LocalDateTime.of(2024, 12, 31, 23, 59);

            // 33.333...% should round to 33.33
            List<Object[]> countryData = Arrays.asList(
                    new Object[]{"Portugal", 100L},
                    new Object[]{"Spain", 200L}
            );

            when(searchLogRepository.findTopCountries(eq(startDate), eq(endDate), anyInt()))
                    .thenReturn(countryData);
            when(searchLogRepository.countByRegion(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());
            when(searchLogRepository.countByCity(eq(startDate), eq(endDate)))
                    .thenReturn(Collections.emptyList());

            GeoDistributionDto result = service.getGeoDistribution(startDate, endDate, 10);

            assertThat(result.getCountries().get(0).getPercentage()).isEqualTo(33.33);
            assertThat(result.getCountries().get(1).getPercentage()).isEqualTo(66.67);
        }
    }

    @Nested
    @DisplayName("getGeoDistributionForLastDays")
    class GetGeoDistributionForLastDays {

        @Test
        @DisplayName("should delegate to getGeoDistribution with calculated date range")
        void shouldDelegateToGetGeoDistributionWithCalculatedDateRange() {
            when(searchLogRepository.findTopCountries(any(LocalDateTime.class), any(LocalDateTime.class), anyInt()))
                    .thenReturn(Collections.singletonList(new Object[]{"Portugal", 50L}));
            when(searchLogRepository.countByRegion(any(LocalDateTime.class), any(LocalDateTime.class)))
                    .thenReturn(Collections.emptyList());
            when(searchLogRepository.countByCity(any(LocalDateTime.class), any(LocalDateTime.class)))
                    .thenReturn(Collections.emptyList());

            GeoDistributionDto result = service.getGeoDistributionForLastDays(30, 5);

            assertThat(result).isNotNull();
            assertThat(result.getTotalGeolocatedSearches()).isEqualTo(50L);
        }
    }
}