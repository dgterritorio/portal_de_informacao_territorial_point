package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pt.gov.dgt.point.rest.dto.GeoLocationDto;
import pt.gov.dgt.point.rest.entity.SearchLog;
import pt.gov.dgt.point.rest.repository.SearchLogRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for {@link SearchLogService}.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("SearchLogService Tests")
class SearchLogServiceTest {

    @Mock
    private SearchLogRepository searchLogRepository;

    @Mock
    private GeoLocationService geoLocationService;

    private SearchLogService searchLogService;

    @BeforeEach
    void setUp() {
        searchLogService = new SearchLogService(searchLogRepository, geoLocationService);
    }

    @Nested
    @DisplayName("logSearch")
    class LogSearchTests {

        @Test
        @DisplayName("Should log search with geolocation data")
        void shouldLogSearchWithGeolocation() {
            // Given
            GeoLocationDto geoLocation = GeoLocationDto.builder()
                    .country("Portugal")
                    .countryCode("PT")
                    .region("Lisboa")
                    .city("Lisboa")
                    .latitude(38.7223)
                    .longitude(-9.1393)
                    .build();

            when(geoLocationService.getLocation("194.65.10.10")).thenReturn(geoLocation);
            when(searchLogRepository.save(any(SearchLog.class))).thenAnswer(invocation -> {
                SearchLog s = invocation.getArgument(0);
                s.setId(1L);
                return s;
            });

            // When
            searchLogService.logSearch("população", 10, 150, "194.65.10.10", "Mozilla/5.0");

            // Then
            ArgumentCaptor<SearchLog> captor = ArgumentCaptor.forClass(SearchLog.class);
            verify(searchLogRepository).save(captor.capture());

            SearchLog saved = captor.getValue();
            assertThat(saved.getQuery()).isEqualTo("população");
            assertThat(saved.getResultsCount()).isEqualTo(10);
            assertThat(saved.getResponseTimeMs()).isEqualTo(150);
            assertThat(saved.getIpAddress()).isEqualTo("194.65.10.10");
            assertThat(saved.getUserAgent()).isEqualTo("Mozilla/5.0");
            assertThat(saved.getCountry()).isEqualTo("Portugal");
            assertThat(saved.getRegion()).isEqualTo("Lisboa");
            assertThat(saved.getCity()).isEqualTo("Lisboa");
            assertThat(saved.getLatitude()).isEqualTo(38.7223);
            assertThat(saved.getLongitude()).isEqualTo(-9.1393);
        }

        @Test
        @DisplayName("Should log search without geolocation when not available")
        void shouldLogSearchWithoutGeolocation() {
            // Given
            when(geoLocationService.getLocation("192.168.1.1")).thenReturn(null);
            when(searchLogRepository.save(any(SearchLog.class))).thenAnswer(invocation -> {
                SearchLog s = invocation.getArgument(0);
                s.setId(2L);
                return s;
            });

            // When
            searchLogService.logSearch("dados", 5, 200, "192.168.1.1", "Chrome");

            // Then
            ArgumentCaptor<SearchLog> captor = ArgumentCaptor.forClass(SearchLog.class);
            verify(searchLogRepository).save(captor.capture());

            SearchLog saved = captor.getValue();
            assertThat(saved.getQuery()).isEqualTo("dados");
            assertThat(saved.getResultsCount()).isEqualTo(5);
            assertThat(saved.getResponseTimeMs()).isEqualTo(200);
            assertThat(saved.getCountry()).isNull();
            assertThat(saved.getRegion()).isNull();
            assertThat(saved.getCity()).isNull();
            assertThat(saved.getLatitude()).isNull();
            assertThat(saved.getLongitude()).isNull();
        }

        @Test
        @DisplayName("Should handle exception during log search gracefully")
        void shouldHandleExceptionDuringLogSearch() {
            // Given
            when(geoLocationService.getLocation("194.65.10.10")).thenThrow(new RuntimeException("DB error"));

            // When - should not throw
            searchLogService.logSearch("test", 1, 100, "194.65.10.10", "Browser");

            // Then - search log should not be saved since exception is caught
            verify(searchLogRepository, never()).save(any());
        }

        @Test
        @DisplayName("Should log search with null IP address")
        void shouldLogSearchWithNullIpAddress() {
            // Given
            when(geoLocationService.getLocation(null)).thenReturn(null);
            when(searchLogRepository.save(any(SearchLog.class))).thenAnswer(invocation -> {
                SearchLog s = invocation.getArgument(0);
                s.setId(3L);
                return s;
            });

            // When
            searchLogService.logSearch("test query", 0, 50, null, "Safari");

            // Then
            ArgumentCaptor<SearchLog> captor = ArgumentCaptor.forClass(SearchLog.class);
            verify(searchLogRepository).save(captor.capture());
            assertThat(captor.getValue().getQuery()).isEqualTo("test query");
            assertThat(captor.getValue().getIpAddress()).isNull();
        }
    }

    @Nested
    @DisplayName("logSearchError")
    class LogSearchErrorTests {

        @Test
        @DisplayName("Should log search error with error message")
        void shouldLogSearchErrorWithErrorMessage() {
            // Given
            when(geoLocationService.getLocation("194.65.10.10")).thenReturn(null);
            when(searchLogRepository.save(any(SearchLog.class))).thenAnswer(invocation -> {
                SearchLog s = invocation.getArgument(0);
                s.setId(10L);
                return s;
            });

            // When
            searchLogService.logSearchError("população", "Service unavailable", 5000, "194.65.10.10", "Mozilla/5.0");

            // Then
            ArgumentCaptor<SearchLog> captor = ArgumentCaptor.forClass(SearchLog.class);
            verify(searchLogRepository).save(captor.capture());

            SearchLog saved = captor.getValue();
            assertThat(saved.getQuery()).isEqualTo("população");
            assertThat(saved.getResultsCount()).isEqualTo(0);
            assertThat(saved.getResponseTimeMs()).isEqualTo(5000);
            assertThat(saved.getErrorMessage()).isEqualTo("Service unavailable");
            assertThat(saved.getCacheHit()).isFalse();
        }

        @Test
        @DisplayName("Should log search error with geolocation data")
        void shouldLogSearchErrorWithGeolocation() {
            // Given
            GeoLocationDto geoLocation = GeoLocationDto.builder()
                    .country("Portugal")
                    .region("Porto")
                    .city("Porto")
                    .latitude(41.1579)
                    .longitude(-8.6291)
                    .build();

            when(geoLocationService.getLocation("194.65.10.10")).thenReturn(geoLocation);
            when(searchLogRepository.save(any(SearchLog.class))).thenAnswer(invocation -> {
                SearchLog s = invocation.getArgument(0);
                s.setId(11L);
                return s;
            });

            // When
            searchLogService.logSearchError("test", "Timeout", 3000, "194.65.10.10", "Chrome");

            // Then
            ArgumentCaptor<SearchLog> captor = ArgumentCaptor.forClass(SearchLog.class);
            verify(searchLogRepository).save(captor.capture());

            SearchLog saved = captor.getValue();
            assertThat(saved.getCountry()).isEqualTo("Portugal");
            assertThat(saved.getRegion()).isEqualTo("Porto");
            assertThat(saved.getCity()).isEqualTo("Porto");
            assertThat(saved.getErrorMessage()).isEqualTo("Timeout");
        }

        @Test
        @DisplayName("Should handle exception during error logging gracefully")
        void shouldHandleExceptionDuringErrorLogging() {
            // Given
            when(geoLocationService.getLocation("194.65.10.10")).thenThrow(new RuntimeException("DB error"));

            // When - should not throw
            searchLogService.logSearchError("test", "Error", 100, "194.65.10.10", "Browser");

            // Then - should not save
            verify(searchLogRepository, never()).save(any());
        }
    }
}