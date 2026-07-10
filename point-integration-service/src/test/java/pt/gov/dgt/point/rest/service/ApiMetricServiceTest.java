package pt.gov.dgt.point.rest.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pt.gov.dgt.point.rest.entity.ApiMetric;
import pt.gov.dgt.point.rest.repository.ApiMetricRepository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@DisplayName("ApiMetricService")
class ApiMetricServiceTest {

    @Mock
    private ApiMetricRepository apiMetricRepository;

    private ApiMetricService service;

    @BeforeEach
    void setUp() {
        service = new ApiMetricService(apiMetricRepository);
    }

    @Nested
    @DisplayName("logApiMetric")
    class LogApiMetric {

        @Test
        @DisplayName("should save API metric with correct fields")
        void shouldSaveApiMetricWithCorrectFields() {
            ArgumentCaptor<ApiMetric> captor = ArgumentCaptor.forClass(ApiMetric.class);
            when(apiMetricRepository.save(captor.capture())).thenAnswer(invocation -> invocation.getArgument(0));

            service.logApiMetric("/api/search", "GET", 200, 150);

            verify(apiMetricRepository).save(any(ApiMetric.class));
            ApiMetric saved = captor.getValue();
            assertThat(saved.getEndpoint()).isEqualTo("/api/search");
            assertThat(saved.getMethod()).isEqualTo("GET");
            assertThat(saved.getStatusCode()).isEqualTo(200);
            assertThat(saved.getResponseTimeMs()).isEqualTo(150);
            assertThat(saved.getErrorMessage()).isNull();
        }

        @Test
        @DisplayName("should save metric with 404 status code")
        void shouldSaveMetricWith404StatusCode() {
            ArgumentCaptor<ApiMetric> captor = ArgumentCaptor.forClass(ApiMetric.class);
            when(apiMetricRepository.save(captor.capture())).thenAnswer(invocation -> invocation.getArgument(0));

            service.logApiMetric("/api/catalog/999", "GET", 404, 50);

            ApiMetric saved = captor.getValue();
            assertThat(saved.getStatusCode()).isEqualTo(404);
        }

        @Test
        @DisplayName("should save metric with 500 status code")
        void shouldSaveMetricWith500StatusCode() {
            ArgumentCaptor<ApiMetric> captor = ArgumentCaptor.forClass(ApiMetric.class);
            when(apiMetricRepository.save(captor.capture())).thenAnswer(invocation -> invocation.getArgument(0));

            service.logApiMetric("/api/search", "POST", 500, 3000);

            ApiMetric saved = captor.getValue();
            assertThat(saved.getStatusCode()).isEqualTo(500);
            assertThat(saved.getResponseTimeMs()).isEqualTo(3000);
        }

        @Test
        @DisplayName("should not throw when repository save fails")
        void shouldNotThrowWhenRepositorySaveFails() {
            when(apiMetricRepository.save(any(ApiMetric.class)))
                    .thenThrow(new RuntimeException("DB connection failed"));

            // Should not throw - the method catches exceptions internally
            service.logApiMetric("/api/search", "GET", 200, 100);
        }
    }

    @Nested
    @DisplayName("logApiError")
    class LogApiError {

        @Test
        @DisplayName("should save API error metric with error message")
        void shouldSaveApiErrorMetricWithErrorMessage() {
            ArgumentCaptor<ApiMetric> captor = ArgumentCaptor.forClass(ApiMetric.class);
            when(apiMetricRepository.save(captor.capture())).thenAnswer(invocation -> invocation.getArgument(0));

            service.logApiError("/api/search", "GET", 500, 5000, "Internal server error");

            verify(apiMetricRepository).save(any(ApiMetric.class));
            ApiMetric saved = captor.getValue();
            assertThat(saved.getEndpoint()).isEqualTo("/api/search");
            assertThat(saved.getMethod()).isEqualTo("GET");
            assertThat(saved.getStatusCode()).isEqualTo(500);
            assertThat(saved.getResponseTimeMs()).isEqualTo(5000);
            assertThat(saved.getErrorMessage()).isEqualTo("Internal server error");
        }

        @Test
        @DisplayName("should save error metric with null error message")
        void shouldSaveErrorMetricWithNullErrorMessage() {
            ArgumentCaptor<ApiMetric> captor = ArgumentCaptor.forClass(ApiMetric.class);
            when(apiMetricRepository.save(captor.capture())).thenAnswer(invocation -> invocation.getArgument(0));

            service.logApiError("/api/catalog", "DELETE", 503, 10000, null);

            ApiMetric saved = captor.getValue();
            assertThat(saved.getErrorMessage()).isNull();
            assertThat(saved.getStatusCode()).isEqualTo(503);
        }

        @Test
        @DisplayName("should not throw when repository save fails on error logging")
        void shouldNotThrowWhenRepositorySaveFailsOnErrorLogging() {
            when(apiMetricRepository.save(any(ApiMetric.class)))
                    .thenThrow(new RuntimeException("DB connection failed"));

            service.logApiError("/api/search", "GET", 500, 1000, "Error");
        }
    }
}