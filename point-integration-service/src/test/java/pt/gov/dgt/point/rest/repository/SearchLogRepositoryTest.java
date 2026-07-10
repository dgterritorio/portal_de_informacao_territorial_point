package pt.gov.dgt.point.rest.repository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import pt.gov.dgt.point.rest.entity.SearchLog;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/**
 * Repository tests for SearchLogRepository.
 * Uses H2 in-memory database with @DataJpaTest.
 */
@DataJpaTest
@ActiveProfiles("test")
class SearchLogRepositoryTest {

    @Autowired
    private SearchLogRepository searchLogRepository;

    private LocalDateTime now;
    private LocalDateTime oneHourAgo;
    private LocalDateTime oneHourLater;

    @BeforeEach
    void setUp() {
        searchLogRepository.deleteAll();
        now = LocalDateTime.now();
        oneHourAgo = now.minusHours(1);
        oneHourLater = now.plusHours(1);

        SearchLog log1 = SearchLog.builder()
                .query("cadastro")
                .resultsCount(15)
                .responseTimeMs(120)
                .cacheHit(false)
                .ipAddress("192.168.1.1")
                .country("Portugal")
                .region("Lisboa")
                .city("Lisbon")
                .timestamp(now.minusMinutes(30))
                .build();

        SearchLog log2 = SearchLog.builder()
                .query("cartografia")
                .resultsCount(8)
                .responseTimeMs(85)
                .cacheHit(true)
                .ipAddress("192.168.1.2")
                .country("Portugal")
                .region("Porto")
                .city("Porto")
                .timestamp(now.minusMinutes(15))
                .build();

        SearchLog log3 = SearchLog.builder()
                .query("cadastro")
                .resultsCount(12)
                .responseTimeMs(95)
                .cacheHit(true)
                .ipAddress("10.0.0.1")
                .country("Spain")
                .region("Madrid")
                .city("Madrid")
                .timestamp(now.minusMinutes(5))
                .build();

        searchLogRepository.saveAll(List.of(log1, log2, log3));
    }

    @Nested
    @DisplayName("Basic CRUD Operations")
    class BasicCrudTests {

        @Test
        @DisplayName("Should save and retrieve search log")
        void shouldSaveAndRetrieve() {
            List<SearchLog> logs = searchLogRepository.findAll();
            assertThat(logs).hasSize(3);
        }

        @Test
        @DisplayName("Should persist all fields correctly")
        void shouldPersistAllFields() {
            SearchLog log = searchLogRepository.findAll().get(0);
            assertThat(log.getQuery()).isNotNull();
            assertThat(log.getResultsCount()).isNotNull();
            assertThat(log.getResponseTimeMs()).isNotNull();
            assertThat(log.getTimestamp()).isNotNull();
        }
    }

    @Nested
    @DisplayName("Date Range Queries")
    class DateRangeTests {

        @Test
        @DisplayName("Should find logs within date range")
        void shouldFindLogsInDateRange() {
            Page<SearchLog> page = searchLogRepository.findByTimestampBetween(
                    oneHourAgo, oneHourLater, PageRequest.of(0, 10));
            assertThat(page.getContent()).hasSize(3);
        }

        @Test
        @DisplayName("Should return empty for date range with no logs")
        void shouldReturnEmptyForNoLogsInRange() {
            Page<SearchLog> page = searchLogRepository.findByTimestampBetween(
                    now.minusDays(30), now.minusDays(29), PageRequest.of(0, 10));
            assertThat(page.getContent()).isEmpty();
        }

        @Test
        @DisplayName("Should count logs in date range")
        void shouldCountLogsInDateRange() {
            long count = searchLogRepository.countByTimestampBetween(oneHourAgo, oneHourLater);
            assertThat(count).isEqualTo(3);
        }

        @Test
        @DisplayName("Should count zero for date range with no logs")
        void shouldCountZeroForNoLogsInRange() {
            long count = searchLogRepository.countByTimestampBetween(
                    now.minusDays(30), now.minusDays(29));
            assertThat(count).isZero();
        }
    }

    @Nested
    @DisplayName("Analytics Queries")
    class AnalyticsTests {

        @Test
        @DisplayName("Should find top queries in date range")
        void shouldFindTopQueries() {
            List<Object[]> topQueries = searchLogRepository.findTopQueries(oneHourAgo, oneHourLater, 10);
            assertThat(topQueries).isNotEmpty();
            // "cadastro" appears twice, should be first
            Object[] topResult = topQueries.get(0);
            assertThat((String) topResult[0]).isEqualTo("cadastro");
            assertThat((Long) topResult[1]).isEqualTo(2L);
        }

        @Test
        @DisplayName("Should limit top queries results")
        void shouldLimitTopQueries() {
            List<Object[]> topQueries = searchLogRepository.findTopQueries(oneHourAgo, oneHourLater, 1);
            assertThat(topQueries).hasSize(1);
        }

        @Test
        @DisplayName("Should calculate average response time")
        void shouldCalculateAverageResponseTime() {
            Double avgResponseTime = searchLogRepository.findAverageResponseTime(oneHourAgo, oneHourLater);
            assertThat(avgResponseTime).isNotNull();
            assertThat(avgResponseTime).isCloseTo(100.0, within(1.0));
        }

        @Test
        @DisplayName("Should return null average for empty date range")
        void shouldReturnNullAverageForEmptyRange() {
            Double avgResponseTime = searchLogRepository.findAverageResponseTime(
                    now.minusDays(30), now.minusDays(29));
            assertThat(avgResponseTime).isNull();
        }
    }

    @Nested
    @DisplayName("Geolocation Queries")
    class GeolocationTests {

        @Test
        @DisplayName("Should count searches by country")
        void shouldCountByCountry() {
            List<Object[]> results = searchLogRepository.countByCountry(oneHourAgo, oneHourLater);
            assertThat(results).isNotEmpty();
            // Portugal should have 2 searches, Spain should have 1
            boolean foundPortugal = false;
            boolean foundSpain = false;
            for (Object[] row : results) {
                String country = (String) row[0];
                Long count = (Long) row[1];
                if ("Portugal".equals(country)) {
                    assertThat(count).isEqualTo(2L);
                    foundPortugal = true;
                } else if ("Spain".equals(country)) {
                    assertThat(count).isEqualTo(1L);
                    foundSpain = true;
                }
            }
            assertThat(foundPortugal).isTrue();
            assertThat(foundSpain).isTrue();
        }

        @Test
        @DisplayName("Should count searches by region")
        void shouldCountByRegion() {
            List<Object[]> results = searchLogRepository.countByRegion(oneHourAgo, oneHourLater);
            assertThat(results).isNotEmpty();
        }
    }

    @Nested
    @DisplayName("Pagination Tests")
    class PaginationTests {

        @Test
        @DisplayName("Should paginate date range results")
        void shouldPaginateDateRangeResults() {
            Page<SearchLog> page1 = searchLogRepository.findByTimestampBetween(
                    oneHourAgo, oneHourLater, PageRequest.of(0, 2));
            assertThat(page1.getContent()).hasSize(2);
            assertThat(page1.getTotalElements()).isEqualTo(3);

            Page<SearchLog> page2 = searchLogRepository.findByTimestampBetween(
                    oneHourAgo, oneHourLater, PageRequest.of(1, 2));
            assertThat(page2.getContent()).hasSize(1);
        }
    }
}